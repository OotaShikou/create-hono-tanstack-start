function init() {
  return {
    create(info) {
      const ignore = new Set(info.config.ignore || [])
      const ls = info.languageService
      if (ignore.size === 0) return ls

      const drop = (diags) => diags.filter((d) => !ignore.has(d.code))

      const proxy = Object.create(null)
      for (const key of Object.keys(ls)) {
        proxy[key] = (...args) => ls[key].apply(ls, args)
      }
      proxy.getSemanticDiagnostics = (f) => drop(ls.getSemanticDiagnostics(f))
      proxy.getSyntacticDiagnostics = (f) => drop(ls.getSyntacticDiagnostics(f))
      proxy.getSuggestionDiagnostics = (f) => drop(ls.getSuggestionDiagnostics(f))
      return proxy
    },
  }
}
module.exports = init
