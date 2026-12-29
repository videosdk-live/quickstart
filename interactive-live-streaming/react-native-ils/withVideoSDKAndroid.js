const {
  withAppBuildGradle,
  withProjectBuildGradle,
} = require("expo/config-plugins");

// The Android SDK is a snapshot until its release
const SNAPSHOTS = `
allprojects {
  repositories {
    maven { url "https://central.sonatype.com/repository/maven-snapshots/" }
  }
}
`;

// The Android SDK needs core library desugaring
const DESUGARING = `
android {
  compileOptions {
    coreLibraryDesugaringEnabled true
  }
}

dependencies {
  coreLibraryDesugaring "com.android.tools:desugar_jdk_libs:2.1.4"
}
`;

// Appends the block to a generated Gradle file, once
const append = (config, block) => {
  if (!config.modResults.contents.includes(block)) {
    config.modResults.contents += block;
  }
  return config;
};

// Adds what the VideoSDK Android SDK needs to the prebuilt project
module.exports = (config) =>
  withAppBuildGradle(
    withProjectBuildGradle(config, (project) => append(project, SNAPSHOTS)),
    (app) => append(app, DESUGARING),
  );
