# make.sh: two code-free launcher stubs, dev.crema.stub, labelled "Stub One" (v1) and "Stub Two" (v2), debug-signed
# run from android/ in nix develop; writes app/src/androidTest/assets/stub-{1,2}.apk (LabelsTest)
O=$PWD/app/src/androidTest/assets; S=$(mktemp -d); cd $S; B=$ANDROID_HOME/build-tools/36.0.0; J=$ANDROID_HOME/platforms/android-36/android.jar
for v in 1 2; do name=$([ $v = 1 ] && echo "Stub One" || echo "Stub Two")
cat > AndroidManifest-$v.xml <<M
<manifest xmlns:android="http://schemas.android.com/apk/res/android" package="dev.crema.stub" android:versionCode="$v" android:versionName="$v">
  <uses-sdk android:minSdkVersion="26" android:targetSdkVersion="36"/>
  <application android:hasCode="false" android:label="$name">
    <activity android:name="android.app.Activity" android:exported="true" android:label="$name">
      <intent-filter><action android:name="android.intent.action.MAIN"/><category android:name="android.intent.category.LAUNCHER"/></intent-filter>
    </activity>
  </application>
</manifest>
M
$B/aapt2 link --manifest AndroidManifest-$v.xml -I $J -o stub-$v-u.apk || exit 1
$B/zipalign -f 4 stub-$v-u.apk stub-$v-a.apk
$B/apksigner sign --ks ~/.android/debug.keystore --ks-pass pass:android --key-pass pass:android --out stub-$v.apk stub-$v-a.apk || exit 1
done
cp stub-1.apk stub-2.apk $O/
