declare module '*/web/dist/server/server.js' {
  const web: { fetch: (request: Request) => Response | Promise<Response> }
  export default web
}
