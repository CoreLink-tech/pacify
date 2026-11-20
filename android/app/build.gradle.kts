plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
    id("org.jetbrains.kotlin.plugin.compose")
}

android {
    namespace = "tech.corelink.pacify"
    compileSdk = 36

    defaultConfig {
        applicationId = "tech.corelink.pacify"
        minSdk = 26
        targetSdk = 36
        versionCode = (System.getenv("VERSION_CODE") ?: "1").toInt()
        versionName = "0.1." + (System.getenv("VERSION_CODE") ?: "0")
        testInstrumentationRunner = "androidx.test.runner.AndroidJUnitRunner"

        // Clerk publishable key: same instance as the web app
        // (NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY in src/app/layout.tsx and
        // src/middleware.ts, pk_test_...). Publishable keys are safe to ship
        // in client apps; secret keys must never be bundled.
        manifestPlaceholders["clerkPublishableKey"] =
            project.findProperty("clerkPublishableKey") ?: System.getenv("CLERK_PUBLISHABLE_KEY") ?: ""

        // Expose the Clerk publishable key to Kotlin sources via BuildConfig.
        buildConfigField(
            "String",
            "CLERK_PUBLISHABLE_KEY",
            "\"" + manifestPlaceholders["clerkPublishableKey"] + "\""
        )
        buildConfigField(
            "String",
            "API_BASE_URL",
            "\"" + (project.findProperty("apiBaseUrl") ?: System.getenv("NEXT_PUBLIC_APP_URL") ?: "https://pacify-jade.vercel.app") + "\""
        )
    }

    signingConfigs {
        create("release") {
            val ks = System.getenv("KEYSTORE_FILE")
            if (ks != null && file(ks).exists()) {
                storeFile = file(ks)
                storePassword = System.getenv("KEYSTORE_PASSWORD")
                keyAlias = System.getenv("KEY_ALIAS") ?: "pacify"
                keyPassword = System.getenv("KEY_PASSWORD") ?: System.getenv("KEYSTORE_PASSWORD")
            }
        }
    }

    buildTypes {
        release {
            if (System.getenv("KEYSTORE_FILE") != null) signingConfig = signingConfigs.getByName("release")
            isMinifyEnabled = false
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    buildFeatures {
        compose = true
        buildConfig = true
    }
    composeOptions { kotlinCompilerExtensionVersion = "1.5.14" }
    // Kotlin 2.4 compose plugin handles compiler extension; legacy key above is for AGP 8.13 compatibility.
}

dependencies {
    val composeBom = platform("androidx.compose:compose-bom:2024.10.01")
    implementation(composeBom)
    androidTestImplementation(composeBom)

    implementation("androidx.core:core-ktx:1.13.1")
    implementation("androidx.activity:activity-compose:1.9.3")
    implementation("androidx.lifecycle:lifecycle-runtime-ktx:2.8.7")
    implementation("androidx.lifecycle:lifecycle-viewmodel-compose:2.8.7")
    implementation("androidx.compose.ui:ui")
    implementation("androidx.compose.ui:ui-graphics")
    implementation("androidx.compose.ui:ui-tooling-preview")
    implementation("androidx.compose.material3:material3")
    implementation("androidx.compose.material:material-icons-extended")

    // Clerk Android SDK: same provider as the web app (@clerk/nextjs).
    implementation("com.clerk:clerk-android-api:1.4.1")
    implementation("com.squareup.okhttp3:okhttp:4.12.0")
    implementation("org.jetbrains.kotlinx:kotlinx-serialization-json:1.7.3")

    debugImplementation("androidx.compose.ui:ui-tooling")
    debugImplementation("androidx.compose.ui:ui-test-manifest")

    testImplementation("junit:junit:4.13.2")
    testImplementation("org.jetbrains.kotlinx:kotlinx-coroutines-test:1.8.1")
    androidTestImplementation("androidx.test.ext:junit:1.2.1")
    androidTestImplementation("androidx.test.espresso:espresso-core:3.6.1")
}
