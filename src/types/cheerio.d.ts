// Compatibility declaration for environments resolving an older Cheerio package.
declare module 'cheerio' {
  export function load(html: string): any;
}
