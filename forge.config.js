const { FusesPlugin } = require('@electron-forge/plugin-fuses')
const { FuseV1Options, FuseVersion } = require('@electron/fuses')

module.exports = {
  // electron-vite writes its build to out/, so keep Forge's packaged output elsewhere.
  outDir: 'dist',
  packagerConfig: {
    asar: true,
    // Keep the executable name equal to the package name on every OS (the Linux makers require it).
    // The display name comes from productName in package.json.
    executableName: 'met-graph',
    // Package only the electron-vite build output. (Supplying our own rule replaces Forge's
    // default of ignoring /out/.) All runtime code is bundled by Vite, so node_modules is not needed.
    ignore: (file) => file !== '' && file !== '/package.json' && !file.startsWith('/out'),
    // Icon: put build/icon.ico (Windows) / build/icon.icns (macOS) in place and add
    //   icon: './build/icon'
  },
  rebuildConfig: {},
  makers: [
    // Windows installer. Code signing: see https://www.electronforge.io/guides/code-signing
    { name: '@electron-forge/maker-squirrel', config: {} },
    { name: '@electron-forge/maker-zip', platforms: ['darwin'] },
    { name: '@electron-forge/maker-deb', config: {} },
    { name: '@electron-forge/maker-rpm', config: {} },
  ],
  plugins: [
    { name: '@electron-forge/plugin-auto-unpack-natives', config: {} },
    // Fuses harden the packaged app; they are flipped at package time, before signing.
    new FusesPlugin({
      version: FuseVersion.V1,
      [FuseV1Options.RunAsNode]: false,
      [FuseV1Options.EnableCookieEncryption]: true,
      [FuseV1Options.EnableNodeOptionsEnvironmentVariable]: false,
      [FuseV1Options.EnableNodeCliInspectArguments]: false,
      [FuseV1Options.EnableEmbeddedAsarIntegrityValidation]: true,
      [FuseV1Options.OnlyLoadAppFromAsar]: true,
    }),
  ],
}
