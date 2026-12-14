// SPDX-License-Identifier: EUPL-1.2
import { createContext, lazy, Suspense, useContext, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { useMunicipalContext } from '../context/MunicipalContext'
import { useActiveSession } from '../context/ActiveSessionContext'
import ErrorBoundary from '../components/ErrorBoundary/ErrorBoundary'
import { loadRoute, modulesFor, parseDeployment } from './registry'
import type { ModuleArtifact, RouteContribution } from './registry'

const ExtensionContext = createContext<{
  modules: ModuleArtifact[]
  configured: boolean
  loading: boolean
  municipality: string | null
}>({ modules: [], configured: false, loading: false, municipality: null })

export function DeploymentExtensions({ children }: { readonly children: ReactNode }) {
  const { policyScope: municipality } = useMunicipalContext()
  const [deployment, setDeployment] = useState<ModuleArtifact[] | null>()
  useEffect(() => {
    const controller = new AbortController()
    void (async () => {
      try {
        const response = await fetch('/extensions/manifest.json', { cache: 'no-store', signal: controller.signal })
        if (response.status === 404) {
          if (!controller.signal.aborted) setDeployment(null)
          return
        }
        if (!response.ok) throw new Error(`Extension manifest failed: ${response.status}`)
        const modules = parseDeployment(await response.json())
        if (!controller.signal.aborted) setDeployment(modules)
      } catch (error) {
        if (!controller.signal.aborted) {
          console.error(error)
          setDeployment([])
        }
      }
    })()
    return () => controller.abort()
  }, [])
  const value = useMemo(() => ({
    modules: modulesFor(deployment ?? [], municipality),
    configured: deployment !== null,
    loading: deployment === undefined,
    municipality,
  }), [deployment, municipality])
  return <ExtensionContext.Provider value={value}>{children}</ExtensionContext.Provider>
}

export function useDeploymentExtensions() {
  return useContext(ExtensionContext)
}

// Compatibility for optional links in the bundled upstream pages.
export function useHasExtension(id: string) {
  const { configured, modules } = useDeploymentExtensions()
  return !configured || modules.some((module) => module.id === id)
}

function Stylesheet({ href }: { readonly href?: string }) {
  useEffect(() => {
    if (!href) return
    const link = document.createElement('link')
    link.rel = 'stylesheet'
    link.href = href
    document.head.append(link)
    return () => link.remove()
  }, [href])
  return null
}

export function canOpen(route: RouteContribution, user: { roles: string[] } | null) {
  return (route.access === 'public' || !!user) &&
    (!route.roles?.length || !!user?.roles.some((role) => route.roles?.includes(role)))
}

export function canNavigate(route: RouteContribution, user: { roles: string[] } | null) {
  const { navigation } = route
  return !!navigation && canOpen(route, user) &&
    (!navigation.roles?.length || !!user?.roles.some((role) => navigation.roles?.includes(role)))
}

export function ExtensionRoute({ artifact, route }: {
  readonly artifact: ModuleArtifact
  readonly route: RouteContribution
}) {
  const { user } = useActiveSession()
  const { modules, municipality } = useDeploymentExtensions()
  const Page = useMemo(() => lazy(async () => {
    const { Page: Contribution, services } = await loadRoute(
      artifact.id,
      route.path,
      modules,
      (entry) => import(/* @vite-ignore */ entry),
    )
    return { default: () => <Contribution services={services} /> }
  }), [artifact, route, modules])
  if (!canOpen(route, user)) return <p role="status">No tienes acceso a esta sección.</p>
  return (
    <ErrorBoundary key={`${artifact.id}:${municipality}`}>
      <Stylesheet href={artifact.style} />
      <Suspense fallback={<p role="status">Cargando módulo…</p>}>
        <Page />
      </Suspense>
    </ErrorBoundary>
  )
}
