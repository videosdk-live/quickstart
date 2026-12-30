const { withAppBuildGradle } = require("expo/config-plugins");

// Turns on core library desugaring in android/app/build.gradle
module.exports = (config) =>
  withAppBuildGradle(config, (config) => {
    if (!config.modResults.contents.includes("desugar_jdk_libs")) {
      config.modResults.contents += `
android {
    compileOptions {
        coreLibraryDesugaringEnabled true
    }
}

dependencies {
    coreLibraryDesugaring("com.android.tools:desugar_jdk_libs:2.1.4")
}
`;
    }
    return config;
  });
