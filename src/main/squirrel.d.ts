// electron-squirrel-startup ships no type declarations.
declare module 'electron-squirrel-startup' {
  /** true when the app was launched by the Squirrel installer and should quit immediately */
  const handledSquirrelEvent: boolean
  export default handledSquirrelEvent
}
