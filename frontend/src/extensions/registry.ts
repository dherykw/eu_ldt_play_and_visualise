// SPDX-License-Identifier: EUPL-1.2
import type { ComponentType } from 'react'

export const navigationIcons = ['map', 'municipality', 'reports', 'sources', 'layers'] as const
type NavigationIcon = typeof navigationIcons[number]

export interface RouteContribution {
  path: string
  access: 'public' | 'authenticated'
  roles?: string[]
  layout?: 'shell' | 'embedded'
  navigation?: { label: string; testId: string; icon?: NavigationIcon; home?: boolean; roles?: string[] }
}

export interface ModuleArtifact {
  id: string
  version: string
  sdk: 1
  entry: string
  style?: string
  requires: string[]
  uses?: string[]
  routes: RouteContribution[]
  municipalities?: string[]
}

export interface ExtensionModule {
  id: string
  version: string
  routes?: Record<string, ComponentType<{ services: Readonly<Record<string, unknown>> }>>
  service?: unknown
}

function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('Expected an object in the extension manifest')
  }
  return value as Record<string, unknown>
}

function strings(value: unknown): string[] {
  if (!Array.isArray(value) || !value.every((item) => typeof item === 'string' && item.length)) {
    throw new Error('Expected an array of non-empty strings')
  }
  return value
}

const moduleId = /^[a-z][a-z0-9-]*$/
const versionNumber = /^\d+\.\d+\.\d+(?:-[a-zA-Z0-9.-]+)?$/
const routePath = /^\/(?:[A-Za-z0-9_-]+|:[A-Za-z]+)(?:\/(?:[A-Za-z0-9_-]+|:[A-Za-z]+))*$/

export function parseDeployment(value: unknown): ModuleArtifact[] {
  const { modules } = record(value)
  if (!Array.isArray(modules)) throw new Error('Missing extension modules')
  const seenPaths = new Set<string>()
  const byId = new Map<string, ModuleArtifact>()
  for (const rawModule of modules) {
    const { id, version, sdk, entry, style, requires, uses, routes, municipalities } = record(rawModule)
    if (typeof id !== 'string' || !moduleId.test(id) || byId.has(id)) {
      throw new Error('Invalid or duplicate extension ID')
    }
    if (typeof version !== 'string' || !versionNumber.test(version) || sdk !== 1) {
      throw new Error(`Invalid version or incompatible SDK for ${id}`)
    }
    if (entry !== `/extensions/${id}/${version}/module.js`) {
      throw new Error(`Unexpected artifact path for ${id}`)
    }
    if (style !== undefined && style !== `/extensions/${id}/${version}/module.css`) {
      throw new Error(`Unexpected stylesheet path for ${id}`)
    }
    if (routes !== undefined && !Array.isArray(routes)) throw new Error('Invalid extension routes')
    const contributions = (routes ?? []).map((rawRoute): RouteContribution => {
      const { path, access, roles, layout, navigation } = record(rawRoute)
      const canonical = typeof path === 'string' ? path.toLowerCase().replace(/:[a-z]+/g, ':') : ''
      if (typeof path !== 'string' || !routePath.test(path) || seenPaths.has(canonical)) {
        throw new Error('Invalid or duplicate extension route')
      }
      if (access !== 'public' && access !== 'authenticated') throw new Error('Invalid route access')
      if (layout !== undefined && layout !== 'shell' && layout !== 'embedded') throw new Error('Invalid route layout')
      seenPaths.add(canonical)
      let nav: RouteContribution['navigation']
      if (navigation !== undefined) {
        const { label, testId, icon, home, roles: navRoles } = record(navigation)
        if (typeof label !== 'string' || typeof testId !== 'string' || path.includes(':') || layout === 'embedded') {
          throw new Error('Invalid extension navigation')
        }
        if (icon !== undefined && !navigationIcons.some((supported) => supported === icon)) {
          throw new Error('Invalid extension navigation icon')
        }
        if (home !== undefined && typeof home !== 'boolean') throw new Error('Invalid home preference')
        nav = {
          label, testId, home, icon: icon as NavigationIcon | undefined,
          roles: navRoles === undefined ? undefined : strings(navRoles),
        }
      }
      return { path, access, layout, roles: roles === undefined ? undefined : strings(roles), navigation: nav }
    })
    const dependencies = requires === undefined ? [] : strings(requires)
    const services = uses === undefined ? undefined : strings(uses)
    if (services?.some((service) => !dependencies.includes(service))) throw new Error(`Unknown service dependency for ${id}`)
    byId.set(id, {
      id, version, sdk, entry, style,
      requires: dependencies, uses: services,
      routes: contributions,
      municipalities: municipalities === undefined ? undefined : strings(municipalities),
    })
  }
  const visiting = new Set<string>()
  const sorted = new Map<string, ModuleArtifact>()
  const visit = (id: string) => {
    if (sorted.has(id)) return
    if (visiting.has(id)) throw new Error(`Cyclic extension dependency: ${id}`)
    const module = byId.get(id)
    if (!module) throw new Error(`Missing extension dependency: ${id}`)
    visiting.add(id)
    module.requires.forEach(visit)
    visiting.delete(id)
    sorted.set(id, module)
  }
  byId.forEach(({ id }) => visit(id))
  return [...sorted.values()]
}

export function modulesFor(modules: ModuleArtifact[], municipality: string | null) {
  const enabled = new Set<string>()
  return modules.filter((module) => {
    if (module.municipalities && (!municipality || !module.municipalities.includes(municipality))) return false
    if (!module.requires.every((id) => enabled.has(id))) return false
    enabled.add(module.id)
    return true
  })
}

type Importer = (entry: string) => Promise<{ default: ExtensionModule }>

export async function loadRoute(id: string, path: string, modules: ModuleArtifact[], importer: Importer) {
  const byId = new Map(modules.map((module) => [module.id, module]))
  const pending = new Map<string, Promise<ExtensionModule>>()
  const load = (moduleId: string): Promise<ExtensionModule> => {
    const existing = pending.get(moduleId)
    if (existing) return existing
    const artifact = byId.get(moduleId)
    if (!artifact) return Promise.reject(new Error(`Extension unavailable: ${moduleId}`))
    const result = Promise.all((artifact.uses ?? artifact.requires).map(load))
      .then(() => importer(artifact.entry))
      .then(({ default: module }) => {
        if (module?.id !== moduleId || module.version !== artifact.version) throw new Error(`Unexpected module export for ${moduleId}`)
        return module
      })
    pending.set(moduleId, result)
    return result
  }

  const module = await load(id)
  const Page = module.routes?.[path]
  if (typeof Page !== 'function') throw new Error(`Extension route missing: ${path}`)
  const artifact = byId.get(id)!
  const services = Object.fromEntries(await Promise.all(
    (artifact.uses ?? artifact.requires).map(async (dependency) => [dependency, (await load(dependency)).service]),
  ))
  return { Page, services }
}
