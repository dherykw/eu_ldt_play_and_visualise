// import { ReactNode } from 'react';
// import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
// import ErrorPage from './components/pages/ErrorPage/ErrorPage';
// import AuthGuard from './guards/AuthGuard';

// interface Props {
//   children: ReactNode;
// }

// const MainRouter = function mainRouter({ children }: Props) {
//   return (
//     <BrowserRouter>
//       <Routes>
//         <Route element={<AuthGuard />}>
//           <Route path="/" element={<Navigate to="/dashboard" replace />} />
//           <Route path="*" element={children} />
//           <Route path="not-found" element={<ErrorPage code={404} />} />
//           <Route path="internal-server-error" element={<ErrorPage code={500} />} />
//         </Route>
//       </Routes>
//     </BrowserRouter>
//   );
// };

// export default MainRouter;
