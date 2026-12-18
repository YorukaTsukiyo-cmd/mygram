# Mygram

Mygram is an unofficial Android messenger. It uses the Telegram API and it is
built from the open source Telegram for Android code (DrKLO/Telegram).

> Unofficial client. Uses the Telegram API. Not affiliated with Telegram.

## What is different from the original app

- App name: **Mygram**
- Package name: `uz.mygram.app` (debug build: `uz.mygram.app.beta`)
- New launcher icon and splash screen (no Telegram logo)
- One extra feature: **Text tools** (`uz.mygram.tools`). A small screen that
  counts characters, words, lines and paragraphs of a text and copies the
  result. It has its own launcher entry called "Mygram tools".
- `api_id` and `api_hash` are not in the source code. The build reads them from
  `local.properties` or from Gradle properties.

## Build

You need JDK 17, Android SDK 36, build-tools 36.0.0, NDK 27.2.12479018 and
CMake 3.22.1. The project builds with Gradle 9.9.2. The Gradle wrapper in the
repository is older and does not work with the Android Gradle Plugin that the
project uses.

1. Get your own `api_id` and `api_hash` from
   <https://core.telegram.org/api/obtaining_api_id>.
2. Copy the example file and fill in your values:

   ```sh
   cp local.properties.example local.properties
   ```

   ```properties
   TELEGRAM_APP_ID=123456
   TELEGRAM_APP_HASH=0123456789abcdef0123456789abcdef
   ```

3. Build the debug APK:

   ```sh
   gradle :TMessagesProj_App:assembleAfatDebug
   ```

   The APK is at `TMessagesProj_App/build/outputs/apk/afat/debug/app.apk`.

`local.properties` is in `.gitignore`. Never commit your keys.

### Release build

The release build needs a keystore. Put it at
`TMessagesProj/config/release.keystore` and pass the values to Gradle:

```sh
gradle :TMessagesProj_App:assembleAfatRelease \
  -PRELEASE_KEY_ALIAS=mygram \
  -PRELEASE_STORE_PASSWORD=your-store-password \
  -PRELEASE_KEY_PASSWORD=your-key-password
```

### Build on GitHub Actions

The workflow in `.github/workflows/build.yml` builds the debug APK, checks the
package name and the app label, builds the signed release APK, verifies the
signature and uploads both APKs as artifacts.

Add these repository secrets (Settings → Secrets and variables → Actions):

| Secret | Required | Meaning |
| --- | --- | --- |
| `TELEGRAM_APP_ID` | yes | Your api_id |
| `TELEGRAM_APP_HASH` | yes | Your api_hash |
| `KEYSTORE_BASE64` | no | Your keystore file, base64 encoded |
| `KEYSTORE_PASSWORD` | no | Store password |
| `KEY_PASSWORD` | no | Key password |

If `KEYSTORE_BASE64` is missing, the workflow makes a new keystore for that run.
That keystore is not saved, so the next release build has a different key and
Android will not accept it as an update. For a real release, set
`KEYSTORE_BASE64` and keep the keystore file safe.

To make the base64 value:

```sh
base64 -w 0 mygram-release.keystore > keystore.b64
```

## Changes for the versions

Change `APP_VERSION_NAME` and `APP_VERSION_CODE` in `gradle.properties` before
you build a new release.

## License

Mygram is based on Telegram for Android, which is licensed under the
**GNU General Public License v2.0**. See [LICENSE](LICENSE). The source code of
this app is open and stays under the same license. If you give the APK to other
people, you must also give them the source code.

Telegram is a trademark of Telegram Messenger LLP. This project is not
connected to Telegram and is not supported by Telegram.
