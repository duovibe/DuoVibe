import { isSupabaseConfigured, supabase } from './supabase';
import { storage } from './storage';
import { generateGameRounds } from '../data/games';
import type {
  GameRoom,
  GameType,
  Gender,
  RelationshipMode,
  RoomPlayer,
  RoundAnswer,
  UserProfile,
} from '../types';

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function generateInviteCode(): string {
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
  }
  return code;
}

export function normalizeCode(raw: string): string {
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
}

function makeRoomId(): string {
  return `room_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function buildScoreForRound(room: GameRoom, roundIndex: number): RoomPlayer[] {
  const round = room.rounds[roundIndex];
  const roundAnswers = room.answers[roundIndex] || {};
  if (!round || room.players.length < 2) return room.players;

  const [p1, p2] = room.players;
  const a1 = roundAnswers[p1.id];
  const a2 = roundAnswers[p2.id];
  if (!a1 || !a2) return room.players;

  let p1Gain = 0;
  let p2Gain = 0;

  if (round.kind === 'choice-guess') {
    if (a1.guessAnswer && a1.guessAnswer === a2.selfAnswer) p1Gain += 100;
    if (a2.guessAnswer && a2.guessAnswer === a1.selfAnswer) p2Gain += 100;
    if (a1.selfAnswer === a2.selfAnswer) {
      p1Gain += 25;
      p2Gain += 25;
    }
  } else if (round.kind === 'binary-match' || round.kind === 'player-vote') {
    if (a1.selfAnswer === a2.selfAnswer) {
      p1Gain += 100;
      p2Gain += 100;
    } else {
      p1Gain += 20;
      p2Gain += 20;
    }
  } else if (round.kind === 'slider-guess') {
    const s1 = Number(a1.selfAnswer);
    const g1 = Number(a1.guessAnswer ?? 5);
    const s2 = Number(a2.selfAnswer);
    const g2 = Number(a2.guessAnswer ?? 5);
    p1Gain = Math.max(10, 100 - Math.abs(g1 - s2) * 18);
    p2Gain = Math.max(10, 100 - Math.abs(g2 - s1) * 18);
  } else if (round.kind === 'truth-dare') {
    p1Gain = 50;
    p2Gain = 50;
  }

  return room.players.map((p) => {
    if (p.id === p1.id) return { ...p, score: p.score + p1Gain };
    if (p.id === p2.id) return { ...p, score: p.score + p2Gain };
    return p;
  });
}

function mapSupabaseRoom(
  row: Record<string, unknown>,
  answerRows: Array<Record<string, unknown>>,
): GameRoom {
  const answers: Record<number, Record<string, RoundAnswer>> = {};
  for (const a of answerRows) {
    const rIdx = Number(a.round_index);
    if (!answers[rIdx]) answers[rIdx] = {};
    const playerId = String(a.user_id);
    answers[rIdx][playerId] = {
      playerId,
      selfAnswer: String(a.self_answer),
      guessAnswer: a.guess_answer ? String(a.guess_answer) : undefined,
      submittedAt: String(a.created_at ?? new Date().toISOString()),
    };
  }

  return {
    id: String(row.id),
    code: String(row.code),
    hostId: String(row.host_id),
    gameType: row.game_type as GameType,
    relationshipMode: row.relationship_mode as RelationshipMode,
    totalRounds: Number(row.total_rounds),
    currentRound: Number(row.current_round),
    status: row.status as GameRoom['status'],
    players: (row.players as RoomPlayer[]) || [],
    rounds: (row.rounds as GameRoom['rounds']) || [],
    answers,
    playMode: 'online',
    createdAt: String(row.created_at ?? new Date().toISOString()),
    updatedAt: String(row.updated_at ?? new Date().toISOString()),
  };
}

export const roomService = {
  async createRoom(params: {
    host: UserProfile;
    gameType: GameType;
    relationshipMode: RelationshipMode;
    totalRounds: number;
    playMode: 'online' | 'pass-and-play';
    partnerName?: string;
    partnerGender?: Gender;
  }): Promise<GameRoom> {
    const code = generateInviteCode();
    const rounds = generateGameRounds(
      params.gameType,
      params.relationshipMode,
      params.totalRounds,
      params.host.name,
      params.partnerName || 'Partner',
    );

    const hostPlayer: RoomPlayer = {
      id: params.host.id,
      name: params.host.name,
      gender: params.host.gender,
      avatarEmoji: params.host.avatarEmoji,
      isHost: true,
      ready: true,
      score: 0,
    };

    const players: RoomPlayer[] = [hostPlayer];
    if (params.playMode === 'pass-and-play') {
      players.push({
        id: 'local_partner',
        name: (params.partnerName || 'Bestie').trim() || 'Bestie',
        gender: params.partnerGender || (params.relationshipMode === 'female-bff' ? 'female' : 'male'),
        avatarEmoji: params.relationshipMode === 'couple' ? '💗' : '🫶',
        isHost: false,
        ready: true,
        score: 0,
      });
    }

    const canUseRemote = params.playMode === 'online' && isSupabaseConfigured && supabase && !params.host.isDemo;

    if (canUseRemote && supabase) {
      const { data, error } = await supabase
        .from('rooms')
        .insert({
          code,
          host_id: params.host.id,
          game_type: params.gameType,
          relationship_mode: params.relationshipMode,
          total_rounds: params.totalRounds,
          current_round: 0,
          status: 'waiting',
          players,
          rounds,
        })
        .select()
        .single();

      if (error) {
        throw new Error(error.message || 'Could not create online room.');
      }

      const mapped = mapSupabaseRoom(data as Record<string, unknown>, []);
      storage.setActiveRoom(mapped);
      storage.saveLocalRoom(mapped);
      return mapped;
    }

    const room: GameRoom = {
      id: makeRoomId(),
      code,
      hostId: params.host.id,
      gameType: params.gameType,
      relationshipMode: params.relationshipMode,
      totalRounds: params.totalRounds,
      currentRound: 0,
      status: params.playMode === 'pass-and-play' ? 'playing' : 'waiting',
      players,
      rounds,
      answers: {},
      playMode: params.playMode,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    storage.setActiveRoom(room);
    storage.saveLocalRoom(room);
    return room;
  },

  async joinRoomByCode(codeRaw: string, user: UserProfile): Promise<GameRoom> {
    const code = normalizeCode(codeRaw);
    if (code.length < 6) {
      throw new Error('Please enter a valid 6-character invitation code.');
    }

    const joiner: RoomPlayer = {
      id: user.id,
      name: user.name,
      gender: user.gender,
      avatarEmoji: user.avatarEmoji,
      isHost: false,
      ready: true,
      score: 0,
    };

    if (isSupabaseConfigured && supabase && !user.isDemo) {
      const claim = await supabase.rpc('claim_room', { p_code: code });
      if (claim.error) throw new Error(claim.error.message);
      const { data: roomRow, error } = await supabase
        .from('rooms')
        .select('*')
        .eq('code', code)
        .maybeSingle();

      if (error) throw new Error(error.message);
      if (!roomRow) {
        throw new Error(`No room found with code "${code}". Check and try again.`);
      }

      const existingPlayers = (roomRow.players as RoomPlayer[]) || [];
      const alreadyIn = existingPlayers.some((p) => p.id === user.id);
      const updatedPlayers = alreadyIn ? existingPlayers : [...existingPlayers, joiner].slice(0, 2);

      // Update player-vote labels with real names if a second player just joined
      let updatedRounds = (roomRow.rounds as GameRoom['rounds']) || [];
      if (!alreadyIn && updatedPlayers.length === 2 && roomRow.game_type === 'whos-more-likely') {
        updatedRounds = updatedRounds.map((r) => ({
          ...r,
          options: [updatedPlayers[0].name, updatedPlayers[1].name],
        }));
      }

      const { data: updated, error: updateErr } = await supabase
        .from('rooms')
        .update({ players: updatedPlayers, rounds: updatedRounds })
        .eq('id', roomRow.id)
        .select()
        .single();

      if (updateErr) throw new Error(updateErr.message);

      const { data: answerRows } = await supabase
        .from('room_answers')
        .select('*')
        .eq('room_id', roomRow.id);

      const mapped = mapSupabaseRoom(
        updated as Record<string, unknown>,
        (answerRows as Array<Record<string, unknown>>) || [],
      );
      storage.setActiveRoom(mapped);
      storage.saveLocalRoom(mapped);
      return mapped;
    }

    // Local demo lookup
    const localRooms = storage.getLocalRooms();
    const found = localRooms[code];
    if (!found) {
      throw new Error(
        isSupabaseConfigured
          ? `No room found for code "${code}".`
          : `Room "${code}" not found locally. Add Supabase keys for cross-phone rooms, or use Pass & Play.`,
      );
    }

    const alreadyIn = found.players.some((p) => p.id === user.id);
    const players = alreadyIn ? found.players : [...found.players, joiner].slice(0, 2);
    const updated: GameRoom = {
      ...found,
      players,
      updatedAt: new Date().toISOString(),
    };
    storage.saveLocalRoom(updated);
    storage.setActiveRoom(updated);
    return updated;
  },

  async startGame(room: GameRoom): Promise<GameRoom> {
    let rounds = room.rounds;
    if (room.players.length === 2 && room.gameType === 'whos-more-likely') {
      rounds = rounds.map((r) => ({
        ...r,
        options: [room.players[0].name, room.players[1].name],
      }));
    }

    const next: GameRoom = {
      ...room,
      rounds,
      status: 'playing',
      currentRound: 0,
      updatedAt: new Date().toISOString(),
    };

    if (room.playMode === 'online' && isSupabaseConfigured && supabase && !room.id.startsWith('room_')) {
      const { error } = await supabase
        .from('rooms')
        .update({ status: 'playing', current_round: 0, rounds })
        .eq('id', room.id);
      if (error) throw new Error(error.message);
    }

    storage.setActiveRoom(next);
    storage.saveLocalRoom(next);
    return next;
  },

  async addDemoPartner(room: GameRoom, partnerName = 'Aria', partnerGender: Gender = 'female'): Promise<GameRoom> {
    if (room.players.length >= 2) return room;
    const partner: RoomPlayer = {
      id: 'demo_partner',
      name: partnerName,
      gender: partnerGender,
      avatarEmoji: room.relationshipMode === 'couple' ? '💗' : '🦋',
      isHost: false,
      ready: true,
      score: 0,
    };
    const players = [...room.players, partner];
    const rounds =
      room.gameType === 'whos-more-likely'
        ? room.rounds.map((r) => ({ ...r, options: [players[0].name, players[1].name] }))
        : room.rounds;
    const next: GameRoom = {
      ...room,
      players,
      rounds,
      updatedAt: new Date().toISOString(),
    };
    storage.setActiveRoom(next);
    storage.saveLocalRoom(next);
    return next;
  },

  async submitAnswer(
    room: GameRoom,
    playerId: string,
    selfAnswer: string,
    guessAnswer?: string,
  ): Promise<GameRoom> {
    const rIdx = room.currentRound;
    const existingForRound = { ...(room.answers[rIdx] || {}) };
    existingForRound[playerId] = {
      playerId,
      selfAnswer,
      guessAnswer,
      submittedAt: new Date().toISOString(),
    };

    const nextAnswers = { ...room.answers, [rIdx]: existingForRound };
    let nextPlayers = room.players;
    let nextStatus = room.status;

    const allAnswered =
      room.players.length >= 2 && room.players.every((p) => Boolean(existingForRound[p.id]));

    if (room.playMode === 'online' && isSupabaseConfigured && supabase && !room.id.startsWith('room_')) {
      const { error } = await supabase.from('room_answers').upsert(
        {
          room_id: room.id,
          round_index: rIdx,
          user_id: playerId,
          self_answer: selfAnswer,
          guess_answer: guessAnswer || null,
        },
        { onConflict: 'room_id,round_index,user_id' },
      );
      if (error) throw new Error(error.message);
    }

    if (allAnswered) {
      const scoredRoom: GameRoom = { ...room, answers: nextAnswers };
      nextPlayers = buildScoreForRound(scoredRoom, rIdx);
      nextStatus = 'revealed';

      if (room.playMode === 'online' && isSupabaseConfigured && supabase && !room.id.startsWith('room_')) {
        await supabase
          .from('rooms')
          .update({ status: 'revealed', players: nextPlayers })
          .eq('id', room.id);
      }
    }

    const updated: GameRoom = {
      ...room,
      answers: nextAnswers,
      players: nextPlayers,
      status: nextStatus,
      updatedAt: new Date().toISOString(),
    };
    storage.setActiveRoom(updated);
    storage.saveLocalRoom(updated);
    return updated;
  },

  async nextRound(room: GameRoom): Promise<GameRoom> {
    const isLast = room.currentRound + 1 >= room.rounds.length;
    const nextIndex = isLast ? room.currentRound : room.currentRound + 1;
    const nextStatus: GameRoom['status'] = isLast ? 'finished' : 'playing';

    if (room.playMode === 'online' && isSupabaseConfigured && supabase && !room.id.startsWith('room_')) {
      const { error } = await supabase
        .from('rooms')
        .update({ current_round: nextIndex, status: nextStatus })
        .eq('id', room.id);
      if (error) throw new Error(error.message);
    }

    const updated: GameRoom = {
      ...room,
      currentRound: nextIndex,
      status: nextStatus,
      updatedAt: new Date().toISOString(),
    };
    if (isLast) {
      storage.bumpStat('gamesPlayed', 1);
    }
    storage.setActiveRoom(updated);
    storage.saveLocalRoom(updated);
    return updated;
  },

  async fetchRoomState(roomId: string): Promise<GameRoom | null> {
    if (!isSupabaseConfigured || !supabase || roomId.startsWith('room_')) {
      return storage.getActiveRoom();
    }
    const { data: roomRow } = await supabase
      .from('rooms')
      .select('*')
      .eq('id', roomId)
      .maybeSingle();
    if (!roomRow) return null;

    const { data: answerRows } = await supabase
      .from('room_answers')
      .select('*')
      .eq('room_id', roomId);

    const mapped = mapSupabaseRoom(
      roomRow as Record<string, unknown>,
      (answerRows as Array<Record<string, unknown>>) || [],
    );
    storage.setActiveRoom(mapped);
    storage.saveLocalRoom(mapped);
    return mapped;
  },

  subscribeToRoom(roomId: string, onUpdate: (room: GameRoom) => void): () => void {
    if (!isSupabaseConfigured || !supabase || roomId.startsWith('room_')) {
      return () => {};
    }

    const channel = supabase
      .channel(`duovibe-room-${roomId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'rooms', filter: `id=eq.${roomId}` },
        async () => {
          const fresh = await roomService.fetchRoomState(roomId);
          if (fresh) onUpdate(fresh);
        },
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'room_answers', filter: `room_id=eq.${roomId}` },
        async () => {
          const fresh = await roomService.fetchRoomState(roomId);
          if (fresh) onUpdate(fresh);
        },
      )
      .subscribe();

    return () => {
      supabase?.removeChannel(channel);
    };
  },
};
