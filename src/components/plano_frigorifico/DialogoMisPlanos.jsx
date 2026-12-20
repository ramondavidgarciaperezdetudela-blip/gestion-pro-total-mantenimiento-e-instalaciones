import React, { useMemo, useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Search, Box, Calculator, FolderOpen, Plus, AlertTriangle } from 'lucide-react';

/**
 * Menú de planos: todos los planos guardados, agrupados por cliente, con acceso directo a abrirlos,
 * a su vista 3D y a su cálculo. Los que no tienen cliente salen aparte, avisados, porque no aparecen en ninguna ficha.
 */
export default function DialogoMisPlanos({ open, onClose, planos = [], planoActualId, onAbrir, onNuevo }) {
  const [q, setQ] = useState('');
  const grupos = useMemo(() => {
    const t = q.trim().toLowerCase();
    const lista = planos.filter((p) => !t || `${p.name || ''} ${p.contact_name || ''}`.toLowerCase().includes(t));
    const m = new Map();
    for (const p of lista) {
      const k = p.contact_id ? (p.contact_name || 'Cliente') : '';
      if (!m.has(k)) m.set(k, []);
      m.get(k).push(p);
    }
    return [...m.entries()].sort((a, b) => (a[0] === '' ? -1 : b[0] === '' ? 1 : a[0].localeCompare(b[0], 'es')));
  }, [planos, q]);

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) onClose(); }}>
      <DialogContent className="max-h-[88vh] max-w-2xl overflow-y-auto" data-prueba="menu-planos">
        <DialogHeader><DialogTitle className="flex items-center gap-2 text-sm"><FolderOpen className="h-5 w-5 text-sky-600" />Mis planos ({planos.length})</DialogTitle></DialogHeader>
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-2 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar por plano o cliente" className="w-full rounded-md border border-border bg-input py-2 pl-7 pr-2 text-xs" />
          </div>
          <button type="button" onClick={() => { onNuevo(); onClose(); }} className="flex items-center gap-1 rounded-md bg-primary px-3 text-xs text-primary-foreground"><Plus className="h-3.5 w-3.5" />Nuevo</button>
        </div>
        {grupos.length === 0 && <p className="py-6 text-center text-xs text-muted-foreground">No hay planos que coincidan.</p>}
        {grupos.map(([cliente, lista]) => (
          <div key={cliente || 'sin'} className="space-y-1">
            <p className={`flex items-center gap-1 text-xs font-semibold ${cliente ? 'text-foreground' : 'text-amber-700'}`}>
              {!cliente && <AlertTriangle className="h-3.5 w-3.5" />}{cliente || 'Sin cliente (no salen en ninguna ficha)'}
            </p>
            {lista.map((p) => (
              <div key={p.id} className={`flex items-center gap-2 rounded-md border p-2 text-xs ${p.id === planoActualId ? 'border-primary bg-primary/5' : 'border-border'}`}>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{p.name || 'Sin nombre'}</p>
                  <p className="text-[10px] text-muted-foreground">{(p.elements || []).length} equipos · {(p.walls || []).length} paredes{p.calculos?.fecha ? ' · con cálculo' : ''}{p.vista3d_url ? ' · con vista 3D' : ''}</p>
                </div>
                <button type="button" onClick={() => { onAbrir(p.id, 'plano'); onClose(); }} className="rounded bg-blue-50 px-2 py-1 text-blue-700 hover:bg-blue-100">Abrir</button>
                <button type="button" onClick={() => { onAbrir(p.id, '3d'); onClose(); }} className="flex items-center gap-1 rounded bg-violet-50 px-2 py-1 text-violet-700 hover:bg-violet-100"><Box className="h-3 w-3" />3D</button>
                <button type="button" onClick={() => { onAbrir(p.id, 'calculo'); onClose(); }} className="flex items-center gap-1 rounded bg-emerald-50 px-2 py-1 text-emerald-700 hover:bg-emerald-100"><Calculator className="h-3 w-3" />Cálculo</button>
              </div>
            ))}
          </div>
        ))}
      </DialogContent>
    </Dialog>
  );
}
