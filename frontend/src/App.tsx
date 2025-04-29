
import { Navigate, Route, Routes } from 'react-router-dom'
import AppScaffold from './components/AppScaffold/AppScaffold'
import APPs from './components/pages/APPs/APPs'
import Assets from './components/pages/Assets/Assets'
import Dashboard from './components/pages/Dashboard/Dashboard'
import ErrorPage from './components/pages/ErrorPage/ErrorPage'
import Layout from './components/pages/Layout/Layout'
import LogRevision from './components/pages/LogRevision/LogRevision'
import AuthGuard from './guards/AuthGuard'

function App() {
  return (
    // <Routes>
    //   <Route element={<AuthGuard />}>
    //     <Route element={<AppScaffold />}>
    //     <Route path="/" element={<Navigate to="/dashboard" replace />} />
    //       <Route path="/dashboard" element={<Dashboard />} />
    //       <Route path="/layout" element={<Layout />} />
    //       <Route path="/apps" element={<APPs />} />
    //       <Route path="/assets" element={<Assets />} />
    //       <Route path="/log-revision" element={<LogRevision />} />
    //       <Route path="*" element={<Navigate to="/not-found" replace />} />
    //     </Route>
    //   </Route>
    // </Routes>
    
    <Routes>

      <Route element={<AuthGuard />}>
        <Route element={<AppScaffold />}>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/layout" element={<Layout />} />
          <Route path="/apps" element={<APPs />} />
          <Route path="/assets" element={<Assets />} />
          <Route path="/log-revision" element={<LogRevision />} />
          {/* <Route path="/not-found" element={<NotFound />} /> */}
          <Route path="not-found" element={<ErrorPage code={404} />} />
          <Route path="internal-server-error" element={<ErrorPage code={500} />} />
<Route path="*" element={<Navigate to="/404" />} />
        </Route>
      </Route>

    </Routes>
  )
}

export default App
