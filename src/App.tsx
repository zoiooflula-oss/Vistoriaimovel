import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import Dashboard from './pages/Dashboard'
import Cadastros from './pages/Cadastros'
import WizardVistoria from './pages/WizardVistoria'
import VistoriaDetalhe from './pages/VistoriaDetalhe'
import Comparativo from './pages/Comparativo'
import Configuracoes from './pages/Configuracoes'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/cadastros" element={<Cadastros />} />
          <Route path="/vistoria/nova" element={<WizardVistoria />} />
          <Route path="/vistoria/:id/editar" element={<WizardVistoria />} />
          <Route path="/vistoria/:id" element={<VistoriaDetalhe />} />
          <Route path="/comparar" element={<Comparativo />} />
          <Route path="/configuracoes" element={<Configuracoes />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
