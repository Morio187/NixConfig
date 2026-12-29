import java.security.MessageDigest

plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
    id("org.jetbrains.kotlin.plugin.compose")
}

android {
    namespace = "dev.crema.launcher"
    compileSdk = 36
    buildToolsVersion = "36.0.0" // the one the nix SDK ships (flake.nix); it is read-only
    defaultConfig {
        applicationId = "dev.crema.launcher"
        minSdk = 36 // Android 16: the Pixel 10 Pro and nothing older
        targetSdk = 36
        versionCode = 1
        versionName = "0.1"
        testInstrumentationRunner = "androidx.test.runner.AndroidJUnitRunner"
        ndk { abiFilters += listOf("arm64-v8a", "x86_64") } // the Pixel and the emulator: the OCR's native code only for these two
    }
    buildTypes {
        release {
            isMinifyEnabled = true
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro")
            signingConfig = signingConfigs.getByName("debug") // a local test build; the real key never enters the repo
        }
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlin { jvmToolchain(17) }
    buildFeatures { compose = true }
    packaging { jniLibs { useLegacyPackaging = true } } // the OCR's native code compressed in the APK (about half), unpacked at install
    androidResources { noCompress += "wav" } // SoundPool opens them as file descriptors
}

// the one JitPack file, pinned: preBuild, the first task of every variant (debug, release, their tests), checks it
// before anything compiles, merges or packages it
val tessAar = "cz.adaptech.tesseract4android:tesseract4android:4.9.0"
val tessSha256 = "bce5d6413a1a5ae3d7240033fbbc851ba3217d0a08d9769400e17a077f42cb2a"
val checkTessAar by tasks.registering {
    val aar = configurations.detachedConfiguration(dependencies.create("$tessAar@aar")).apply { isTransitive = false }
    inputs.files(aar)
    doLast {
        val f = aar.singleFile
        val sum = MessageDigest.getInstance("SHA-256").digest(f.readBytes()).joinToString("") { "%02x".format(it) }
        if (sum != tessSha256) throw GradleException("$tessAar: sha256 $sum is not the pinned $tessSha256 ($f); not building with it")
    }
}
tasks.named("preBuild") { dependsOn(checkTessAar) }

dependencies {
    val bom = platform("androidx.compose:compose-bom:2025.06.00")
    implementation(bom)
    implementation("androidx.compose.ui:ui")
    implementation("androidx.compose.foundation:foundation")
    implementation("androidx.compose.material3:material3")
    implementation("androidx.activity:activity-compose:1.10.1")
    implementation("androidx.core:core-ktx:1.16.0")
    implementation("androidx.lifecycle:lifecycle-runtime-compose:2.9.1")
    implementation("androidx.javascriptengine:javascriptengine:1.0.0")
    implementation("com.squareup.okhttp3:okhttp:4.12.0") // the sync's HTTPS and WebSocket
    implementation("org.jetbrains.kotlinx:kotlinx-coroutines-guava:1.10.2")
    implementation("androidx.camera:camera-camera2:1.4.2") // pairing's QR scan: CameraX and ZXing, no Play services
    implementation("androidx.camera:camera-lifecycle:1.4.2")
    implementation("androidx.camera:camera-view:1.4.2")
    implementation("com.google.zxing:core:3.5.3")
    implementation(tessAar) // photo text search: Tesseract and Leptonica (Apache 2.0, BSD); licences in assets/licences
    testImplementation("junit:junit:4.13.2")
    testImplementation("org.json:json:20250517")
    testImplementation("com.google.android.material:material:1.12.0") // its colour utilities: tools/MonetTable, the system scheme per look
    androidTestImplementation(bom)
    androidTestImplementation("androidx.compose.ui:ui-test-junit4")
    androidTestImplementation("androidx.test:runner:1.6.2")
    androidTestImplementation("androidx.test:core:1.6.1")
    androidTestImplementation("androidx.test.uiautomator:uiautomator:2.3.0")
    debugImplementation("androidx.compose.ui:ui-test-manifest")
}
