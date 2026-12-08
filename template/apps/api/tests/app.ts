import type { Container } from '@inferdi/inferdi'
import { openScope, type Scope } from '../src/container'
import { createApp } from '../src/index'

type Fakes = Partial<Omit<Container.Resolve<Scope>, 'env'>>

export const testApp = (fakes: Fakes) =>
  createApp((env) => {
    const scope = openScope(env)
    for (const key of Object.keys(fakes) as (keyof Fakes)[]) {
      const fake = fakes[key]
      if (fake) scope.override(key, fake)
    }
    return scope
  })
