// Lets Google login return to the Android app
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

const path = 'android/app/src/main/AndroidManifest.xml';
if (existsSync(path)) {
  let xml = readFileSync(path, 'utf8');
  if (!xml.includes('RECORD_AUDIO')) {
    xml = xml.replace('</manifest>', `    <uses-permission android:name="android.permission.RECORD_AUDIO" />
    <uses-permission android:name="android.permission.MODIFY_AUDIO_SETTINGS" />
</manifest>`);
    writeFileSync(path, xml);
  }
  if (!xml.includes('android:host="login-callback"')) {
    const filter = `    <intent-filter>
                <action android:name="android.intent.action.VIEW" />
                <category android:name="android.intent.category.DEFAULT" />
                <category android:name="android.intent.category.BROWSABLE" />
                <data android:scheme="com.duovibe.app" android:host="login-callback" />
            </intent-filter>
        </activity>`;
    writeFileSync(path, xml.replace('</activity>', filter));
    console.log('Added login deep link');
  }
}
