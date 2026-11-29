import { useState, useEffect, useMemo, useCallback } from "react";
import { createPortal } from "react-dom";
import {
  LayoutDashboard, Package, ArrowLeftRight, Trophy, Truck, Plus, Trash2,
  Pencil, AlertTriangle, X, Check, TrendingUp, TrendingDown, Wallet,
  ShoppingCart, PackageMinus, PackagePlus, ClipboardList, CircleAlert, Play,
} from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from "recharts";

import { supabase } from './supabase'; // o './supabaseClient' según el nombre que le diste
import './App.css';



// Si window.storage no existe (fuera de Claude.ai), usamos localStorage como respaldo.
if (typeof window !== "undefined" && !window.storage) {
  window.storage = {
    async get(key) {
      const v = localStorage.getItem(key);
      return v === null ? null : { key, value: v, shared: false };
    },
    async set(key, value) {
      localStorage.setItem(key, value);
      return { key, value, shared: false };
    },
    async delete(key) {
      localStorage.removeItem(key);
      return { key, deleted: true, shared: false };
    },
    async list(prefix) {
      const keys = Object.keys(localStorage).filter((k) => !prefix || k.startsWith(prefix));
      return { keys, prefix, shared: false };
    },
  };
}

const STORE_KEY = "control-negocio-datos";

const fmt = (n) =>
  new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN", maximumFractionDigits: 2 }).format(
    Number.isFinite(n) ? n : 0
  );

const fmtDate = (iso) =>
  new Date(iso).toLocaleDateString("es-MX", { day: "2-digit", month: "short", year: "numeric" });

const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

const emptyData = { products: [], transactions: [], orders: [] };
const demoDaysAgo = (days) => new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
const createDemoData = () => ({
  isDemo: true,
  products: [
    { id: "demo-arroz", name: "Arroz extra 1 kg", category: "Abarrotes", stock: 24, minStock: 8, costPrice: 22, salePrice: 32, supplier: "Distribuidora Central" },
    { id: "demo-cafe", name: "Café de olla 250 g", category: "Abarrotes", stock: 5, minStock: 8, costPrice: 48, salePrice: 68, supplier: "Café Don Pepe" },
    { id: "demo-frijol", name: "Frijol negro 1 kg", category: "Granos", stock: 16, minStock: 6, costPrice: 29, salePrice: 42, supplier: "Distribuidora Central" },
    { id: "demo-aceite", name: "Aceite vegetal 900 ml", category: "Abarrotes", stock: 3, minStock: 8, costPrice: 34, salePrice: 49, supplier: "Abarrotes del Pacífico" },
    { id: "demo-leche", name: "Leche entera 1 L", category: "Lácteos", stock: 0, minStock: 6, costPrice: 23, salePrice: 32, supplier: "Lácteos La Vaca" },
    { id: "demo-galletas", name: "Galletas de vainilla", category: "Dulcería", stock: 18, minStock: 5, costPrice: 14, salePrice: 22, supplier: "Dulces del Centro" },
  ],
  transactions: [
    { id: "demo-t1", date: demoDaysAgo(1), type: "venta", productId: "demo-arroz", productName: "Arroz extra 1 kg", quantity: 3, unitPrice: 32, total: 96, note: "" },
    { id: "demo-t2", date: demoDaysAgo(2), type: "venta", productId: "demo-cafe", productName: "Café de olla 250 g", quantity: 2, unitPrice: 68, total: 136, note: "" },
    { id: "demo-t3", date: demoDaysAgo(4), type: "gasto", productId: null, productName: "Pago de luz", quantity: null, unitPrice: null, total: 850, note: "Pago de luz" },
    { id: "demo-t4", date: demoDaysAgo(8), type: "venta", productId: "demo-frijol", productName: "Frijol negro 1 kg", quantity: 4, unitPrice: 42, total: 168, note: "" },
    { id: "demo-t5", date: demoDaysAgo(13), type: "compra", productId: "demo-aceite", productName: "Aceite vegetal 900 ml", quantity: 12, unitPrice: 34, total: 408, note: "Reposición de inventario" },
    { id: "demo-t6", date: demoDaysAgo(20), type: "venta", productId: "demo-arroz", productName: "Arroz extra 1 kg", quantity: 5, unitPrice: 32, total: 160, note: "" },
    { id: "demo-t7", date: demoDaysAgo(37), type: "venta", productId: "demo-galletas", productName: "Galletas de vainilla", quantity: 6, unitPrice: 22, total: 132, note: "" },
    { id: "demo-t8", date: demoDaysAgo(48), type: "gasto", productId: null, productName: "Flete de mercancía", quantity: null, unitPrice: null, total: 450, note: "Flete de mercancía" },
    { id: "demo-t9", date: demoDaysAgo(72), type: "venta", productId: "demo-frijol", productName: "Frijol negro 1 kg", quantity: 3, unitPrice: 42, total: 126, note: "" },
  ],
  orders: [
    { id: "demo-order1", date: demoDaysAgo(1), productId: "demo-leche", productName: "Leche entera 1 L", supplier: "Lácteos La Vaca", quantity: 12, status: "pendiente" },
    { id: "demo-order2", date: demoDaysAgo(3), productId: "demo-aceite", productName: "Aceite vegetal 900 ml", supplier: "Abarrotes del Pacífico", quantity: 10, status: "pendiente" },
    { id: "demo-order3", date: demoDaysAgo(11), productId: "demo-cafe", productName: "Café de olla 250 g", supplier: "Café Don Pepe", quantity: 12, status: "recibido" },
  ],
});

const CSS = `
  .cn-root { font-family: 'Inter', ui-sans-serif, system-ui; background:#070b16; color:#EAF2FF; min-height:100%; }
  .cn-display { font-family: 'Fraunces', Georgia, serif; }
  .cn-mono { font-family: 'IBM Plex Mono', ui-monospace, monospace; }
  .cn-card { background:#0D162A; border:1px solid rgba(111,150,211,0.2); border-radius:14px; }
  .cn-card-raised { background:#121F39; border:1px solid rgba(111,150,211,0.24); border-radius:14px; }
  .cn-input {
    background:#070b16; border:1px solid rgba(111,150,211,0.3); color:#EAF2FF;
    border-radius:8px; padding:8px 10px; font-size:14px; width:100%; outline:none;
  }
  .cn-input:focus { border-color:#4DE3FF; }
  .cn-input::placeholder { color:#7C948A; }
  .cn-label { color:#A9BDB4; font-size:11px; text-transform:uppercase; letter-spacing:0.06em; margin-bottom:4px; display:block; }
  .cn-btn { border-radius:8px; padding:8px 14px; font-size:14px; font-weight:600; cursor:pointer; border:none; transition:filter .15s; display:inline-flex; align-items:center; gap:6px; }
  .cn-btn:hover { filter:brightness(1.1); }
  .cn-btn-amber { background:#4DE3FF; color:#07101D; }
  .cn-btn-outline { background:transparent; color:#F2EFE7; border:1px solid rgba(255,255,255,0.22); }
  .cn-btn-ghost { background:transparent; color:#A9BDB4; }
  .cn-btn-danger { background:rgba(226,112,92,0.15); color:#E2705C; }
  .cn-tab { padding:9px 14px; border-radius:9px; font-size:13.5px; font-weight:600; display:flex; align-items:center; gap:7px; cursor:pointer; color:#A9BDB4; white-space:nowrap; }
  .cn-tab-active { background:#4DE3FF; color:#07101D; }
  .cn-badge { font-size:11px; font-weight:700; padding:3px 9px; border-radius:20px; text-transform:uppercase; letter-spacing:0.03em; }
  .cn-badge-ok { background:rgba(143,191,159,0.18); color:#8FBF9F; }
  .cn-badge-bajo { background:rgba(227,165,66,0.18); color:#E3A542; }
  .cn-badge-agotado { background:rgba(226,112,92,0.18); color:#E2705C; }
  .cn-badge-venta { background:rgba(143,191,159,0.18); color:#8FBF9F; }
  .cn-badge-compra { background:rgba(120,170,220,0.18); color:#8EB8E0; }
  .cn-badge-gasto { background:rgba(226,112,92,0.18); color:#E2705C; }
  .cn-row:hover { background:rgba(255,255,255,0.03); }
  .cn-ledger {
    background:#0F1F1B; border-radius:14px; position:relative;
    border:1px solid rgba(255,255,255,0.08);
  }
  .cn-ledger::after {
    content:""; position:absolute; left:0; right:0; bottom:-9px; height:9px;
    background: repeating-linear-gradient(-45deg, transparent 0 5px, #0F1F1B 5px 10px), #132420;
    -webkit-mask: linear-gradient(#000,#000);
  }
  .cn-scroll::-webkit-scrollbar { height:6px; width:6px; }
  .cn-scroll::-webkit-scrollbar-thumb { background:rgba(255,255,255,0.15); border-radius:3px; }
  table.cn-table { width:100%; border-collapse:collapse; font-size:13.5px; }
  table.cn-table th { text-align:left; color:#7C948A; font-size:11px; text-transform:uppercase; letter-spacing:0.05em; padding:8px 10px; border-bottom:1px solid rgba(255,255,255,0.08); }
  table.cn-table td { padding:9px 10px; border-bottom:1px solid rgba(255,255,255,0.05); vertical-align:middle; }

  /* Utilidades propias (no dependemos de Tailwind) */
  .flex { display:flex; }
  .flex-col { flex-direction:column; }
  .flex-wrap { flex-wrap:wrap; }
  .items-center { align-items:center; }
  .justify-between { justify-content:space-between; }
  .grid { display:grid; }
  .gap-1 { gap:4px; } .gap-2 { gap:8px; } .gap-3 { gap:12px; } .gap-4 { gap:16px; } .gap-5 { gap:20px; } .gap-6 { gap:24px; }
  .p-2 { padding:8px; } .p-4 { padding:16px; } .p-5 { padding:20px; }
  .mb-2 { margin-bottom:8px; } .mb-4 { margin-bottom:16px; } .mb-5 { margin-bottom:20px; } .mb-6 { margin-bottom:24px; }
  .mt-2 { margin-top:8px; } .mt-4 { margin-top:16px; }
  .min-w-\[150px\] { min-width:150px; }
`;

function useStore() {
  const [data, setData] = useState(emptyData);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const res = await window.storage.get(STORE_KEY, false);
        if (res && res.value) {
          const storedData = JSON.parse(res.value);
          if (storedData.isDemo) {
            setData(emptyData);
            await window.storage.set(STORE_KEY, JSON.stringify(emptyData), false);
          } else {
            setData(storedData);
          }
        } else {
          setData(emptyData);
        }
      } catch {
        // no data yet
      } finally {
        setLoaded(true);
      }
    })();
  }, []);

  const persist = useCallback(async (next) => {
    setData(next);
    try {
      await window.storage.set(STORE_KEY, JSON.stringify(next), false);
    } catch {
      // ignore write failure, state still updated locally
    }
  }, []);

  return { data, persist, loaded };
}

function stockStatus(p) {
  if (p.stock <= 0) return { key: "agotado", label: "Agotado" };
  if (p.stock <= p.minStock) return { key: "bajo", label: "Stock bajo" };
  return { key: "ok", label: "OK" };
}

function Badge({ kind, children }) {
  return <span className={`cn-badge cn-badge-${kind}`}>{children}</span>;
}

function StatCard({ icon, label, value, tone }) {
  const toneColor = tone === "up" ? "#8FBF9F" : tone === "down" ? "#E2705C" : "#E3A542";
  return (
    <div className="cn-card p-4 flex flex-col gap-2 min-w-[150px]">
      <div className="flex items-center gap-2" style={{ color: "#7C948A" }}>
        {icon}
        <span className="cn-label" style={{ margin: 0 }}>{label}</span>
      </div>
      <div className="cn-mono" style={{ fontSize: 22, fontWeight: 700, color: toneColor }}>
        {value}
      </div>
    </div>
  );
}

function Field({ label, children }) {
  return (
    <div>
      <span className="cn-label">{label}</span>
      {children}
    </div>
  );
}

// ---------- Dashboard ----------
function Dashboard({ data }) {
  const ingresos = data.transactions.filter((t) => t.type === "venta").reduce((s, t) => s + t.total, 0);
  const gastos = data.transactions
    .filter((t) => t.type === "compra" || t.type === "gasto")
    .reduce((s, t) => s + t.total, 0);
  const ganancia = ingresos - gastos;
  const bajoStock = data.products.filter((p) => stockStatus(p).key !== "ok").length;

  const monthly = useMemo(() => {
    const map = {};
    data.transactions.forEach((t) => {
      const d = new Date(t.date);
      const key = d.toLocaleDateString("es-MX", { month: "short", year: "2-digit" });
      if (!map[key]) map[key] = { name: key, ingresos: 0, gastos: 0, order: d.getFullYear() * 12 + d.getMonth() };
      if (t.type === "venta") map[key].ingresos += t.total;
      else map[key].gastos += t.total;
    });
    return Object.values(map).sort((a, b) => a.order - b.order).slice(-6);
  }, [data.transactions]);

  const topProducts = useMemo(() => {
    const map = {};
    data.transactions.filter((t) => t.type === "venta").forEach((t) => {
      if (!map[t.productId]) map[t.productId] = { name: t.productName, qty: 0, revenue: 0 };
      map[t.productId].qty += t.quantity;
      map[t.productId].revenue += t.total;
    });
    return Object.values(map).sort((a, b) => b.qty - a.qty).slice(0, 5);
  }, [data.transactions]);

  const alerts = data.products.filter((p) => stockStatus(p).key !== "ok");

  return (
    <div className="flex flex-col gap-5">
      <div className="cn-ledger p-5 mb-2">
        <div className="cn-label" style={{ color: "#7C948A" }}>Resumen general</div>
        <div className="flex flex-wrap gap-6 mt-2">
          <div>
            <div className="cn-label">Ingresos</div>
            <div className="cn-mono" style={{ fontSize: 26, color: "#8FBF9F", fontWeight: 700 }}>{fmt(ingresos)}</div>
          </div>
          <div>
            <div className="cn-label">Gastos</div>
            <div className="cn-mono" style={{ fontSize: 26, color: "#E2705C", fontWeight: 700 }}>{fmt(gastos)}</div>
          </div>
          <div>
            <div className="cn-label">Ganancia neta</div>
            <div className="cn-mono" style={{ fontSize: 26, color: ganancia >= 0 ? "#E3A542" : "#E2705C", fontWeight: 700 }}>
              {fmt(ganancia)}
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap gap-4">
        <StatCard icon={<Package size={15} />} label="Productos" value={data.products.length} />
        <StatCard icon={<AlertTriangle size={15} />} label="Alertas de stock" value={bajoStock} tone={bajoStock ? "down" : "up"} />
        <StatCard icon={<ShoppingCart size={15} />} label="Ventas registradas" value={data.transactions.filter((t) => t.type === "venta").length} />
        <StatCard icon={<Truck size={15} />} label="Pedidos pendientes" value={data.orders.filter((o) => o.status === "pendiente").length} tone={data.orders.some((o) => o.status === "pendiente") ? "down" : "up"} />
      </div>

      <div className="grid gap-4" style={{ gridTemplateColumns: "1.4fr 1fr" }}>
        <div className="cn-card p-4">
          <div className="cn-label mb-2">Ingresos vs gastos (últimos meses)</div>
          {monthly.length === 0 ? (
            <div style={{ color: "#7C948A", fontSize: 13, padding: "30px 0", textAlign: "center" }}>
              Aún no hay movimientos registrados.
            </div>
          ) : (
            <div style={{ width: "100%", height: 220 }}>
              <ResponsiveContainer>
                <BarChart data={monthly}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                  <XAxis dataKey="name" stroke="#7C948A" fontSize={12} />
                  <YAxis stroke="#7C948A" fontSize={11} width={45} />
                  <Tooltip
                    contentStyle={{ background: "#1B332C", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 8, fontSize: 12 }}
                    formatter={(v) => fmt(v)}
                  />
                  <Bar dataKey="ingresos" fill="#8FBF9F" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="gastos" fill="#E2705C" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="cn-card p-4">
          <div className="cn-label mb-2">Alertas de inventario</div>
          {alerts.length === 0 ? (
            <div style={{ color: "#7C948A", fontSize: 13, padding: "20px 0" }}>Todo el stock está en orden.</div>
          ) : (
            <div className="flex flex-col gap-2 cn-scroll" style={{ maxHeight: 220, overflowY: "auto" }}>
              {alerts.map((p) => {
                const st = stockStatus(p);
                return (
                  <div key={p.id} className="flex items-center justify-between" style={{ fontSize: 13 }}>
                    <span>{p.name}</span>
                    <div className="flex items-center gap-2">
                      <span className="cn-mono" style={{ color: "#A9BDB4" }}>{p.stock} u.</span>
                      <Badge kind={st.key}>{st.label}</Badge>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <div className="cn-card p-4">
        <div className="cn-label mb-2">Top 5 productos más vendidos</div>
        {topProducts.length === 0 ? (
          <div style={{ color: "#7C948A", fontSize: 13, padding: "10px 0" }}>Registra ventas para ver el ranking.</div>
        ) : (
          <table className="cn-table">
            <thead><tr><th>Producto</th><th>Unidades vendidas</th><th>Ingresos generados</th></tr></thead>
            <tbody>
              {topProducts.map((p, i) => (
                <tr key={i} className="cn-row">
                  <td>{p.name}</td>
                  <td className="cn-mono">{p.qty}</td>
                  <td className="cn-mono" style={{ color: "#8FBF9F" }}>{fmt(p.revenue)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

// ---------- Inventario ----------
function ProductForm({ initial, areas, proveedores, areaForeignKey, proveedorForeignKey, areaIdColumn, proveedorIdColumn, onSave, onCancel, saving, error }) {
  const [validationError, setValidationError] = useState(null);
  const [form, setForm] = useState({
    areaId: initial[areaForeignKey] ?? "",
    proveedorId: initial[proveedorForeignKey] ?? "",
    stock: initial.stock_actual ?? 0,
    minStock: initial.stock_minimo ?? 0,
    costPrice: initial.precio_costo ?? 0,
    salePrice: initial.precio_venta ?? 0,
  });
  const set = (key, value) => setForm((current) => ({ ...current, [key]: value }));

  useEffect(() => {
    const closeOnEscape = (event) => {
      if (event.key === "Escape" && !saving) onCancel();
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [onCancel, saving]);

  const stockValue = Number(form.stock) || 0;
  const minimumValue = Number(form.minStock) || 0;
  const stockStatusLabel = stockValue <= 0
    ? "Agotado"
    : stockValue <= minimumValue
      ? "Stock bajo"
      : "Stock suficiente";
  const stockStatusColor = stockValue <= 0
    ? "#ff829e"
    : stockValue <= minimumValue
      ? "#ffc86b"
      : "#8fbf9f";
  const unitProfit = (Number(form.salePrice) || 0) - (Number(form.costPrice) || 0);

  const handleSave = () => {
    const values = [form.stock, form.minStock, form.costPrice, form.salePrice].map(Number);
    if (values.some((value) => !Number.isFinite(value) || value < 0)) {
      setValidationError("Ingresa cantidades y precios válidos, iguales o mayores que cero.");
      return;
    }
    if (!Number.isInteger(values[0]) || !Number.isInteger(values[1])) {
      setValidationError("El stock actual y el mínimo deben ser números enteros.");
      return;
    }
    setValidationError(null);
    onSave({
      [areaForeignKey]: form.areaId || null,
      [proveedorForeignKey]: form.proveedorId || null,
      stock_actual: values[0],
      stock_minimo: values[1],
      precio_costo: values[2],
      precio_venta: values[3],
    });
  };

  return createPortal((
    <div className="cn-edit-backdrop" onMouseDown={(event) => {
      if (event.target === event.currentTarget && !saving) onCancel();
    }}>
      <section className="cn-edit-dialog" role="dialog" aria-modal="true" aria-labelledby="cn-edit-title">
        <header className="cn-edit-header">
          <div className="cn-edit-product-icon"><Package size={22} /></div>
          <div className="cn-edit-heading">
            <span className="cn-edit-eyebrow">INVENTARIO · EDITAR PRODUCTO</span>
            <h2 id="cn-edit-title">{initial.Nombre_producto}</h2>
            <p>Actualiza sus datos para mantener tu inventario al día.</p>
          </div>
          <button
            type="button"
            className="cn-edit-close"
            aria-label="Cerrar edición"
            disabled={saving}
            onClick={onCancel}
          >
            <X size={18} />
          </button>
        </header>

        <div className="cn-edit-content">
          <section className="cn-edit-section">
            <div className="cn-edit-section-title">
              <span className="cn-edit-section-icon"><Truck size={15} /></span>
              <div>
                <h3>Organización</h3>
                <p>Área y proveedor asignados al producto</p>
              </div>
            </div>
            <div className="cn-edit-fields cn-edit-fields-two">
              <Field label="Área">
                <select className="cn-input" value={form.areaId} onChange={(e) => set("areaId", e.target.value)}>
                  <option value="">Sin área</option>
                  {areas.map((area) => (
                    <option key={area[areaIdColumn]} value={area[areaIdColumn]}>{area.nombre}</option>
                  ))}
                </select>
              </Field>
              <Field label="Proveedor">
                <select className="cn-input" value={form.proveedorId} onChange={(e) => set("proveedorId", e.target.value)}>
                  <option value="">Sin proveedor</option>
                  {proveedores.map((proveedor) => (
                    <option key={proveedor[proveedorIdColumn]} value={proveedor[proveedorIdColumn]}>{proveedor.nombre}</option>
                  ))}
                </select>
              </Field>
            </div>
          </section>

          <section className="cn-edit-section">
            <div className="cn-edit-section-title">
              <span className="cn-edit-section-icon"><Package size={15} /></span>
              <div>
                <h3>Existencias</h3>
                <p>Define cuántas unidades hay y cuándo recibir una alerta</p>
              </div>
              <span className="cn-edit-stock-status" style={{ color: stockStatusColor, borderColor: `${stockStatusColor}40` }}>
                <span style={{ background: stockStatusColor }} />{stockStatusLabel}
              </span>
            </div>
            <div className="cn-edit-fields cn-edit-fields-two">
              <Field label="Stock actual">
                <div className="cn-edit-number">
                  <input type="number" min="0" step="1" className="cn-input" value={form.stock} onChange={(e) => set("stock", e.target.value)} />
                  <span>unidades</span>
                </div>
              </Field>
              <Field label="Stock mínimo">
                <div className="cn-edit-number">
                  <input type="number" min="0" step="1" className="cn-input" value={form.minStock} onChange={(e) => set("minStock", e.target.value)} />
                  <span>unidades</span>
                </div>
              </Field>
            </div>
          </section>

          <section className="cn-edit-section">
            <div className="cn-edit-section-title">
              <span className="cn-edit-section-icon"><Wallet size={15} /></span>
              <div>
                <h3>Precios</h3>
                <p>Controla el costo y el precio al público</p>
              </div>
            </div>
            <div className="cn-edit-fields cn-edit-fields-two">
              <Field label="Costo de compra">
                <div className="cn-edit-money">
                  <span>$</span>
                  <input type="number" min="0" step="0.01" className="cn-input" value={form.costPrice} onChange={(e) => set("costPrice", e.target.value)} />
                  <small>MXN</small>
                </div>
              </Field>
              <Field label="Precio de venta">
                <div className="cn-edit-money cn-edit-money-sale">
                  <span>$</span>
                  <input type="number" min="0" step="0.01" className="cn-input" value={form.salePrice} onChange={(e) => set("salePrice", e.target.value)} />
                  <small>MXN</small>
                </div>
              </Field>
            </div>
            <div className="cn-edit-profit">
              <TrendingUp size={15} />
              <span>Ganancia estimada por unidad</span>
              <strong>{fmt(unitProfit)}</strong>
            </div>
          </section>

          {(validationError || error) && (
            <div className="cn-edit-error" role="alert">
              <AlertTriangle size={16} />
              <span>{validationError || `No se guardaron los cambios: ${error}`}</span>
            </div>
          )}
        </div>

        <footer className="cn-edit-footer">
          <span>Los cambios se guardan directamente en tu base de datos.</span>
          <div className="flex gap-2">
            <button type="button" className="cn-btn cn-btn-ghost" disabled={saving} onClick={onCancel}>Cancelar</button>
            <button type="button" className="cn-btn cn-btn-amber" disabled={saving} onClick={handleSave}>
              <Check size={15} /> {saving ? "Guardando..." : "Guardar cambios"}
            </button>
          </div>
        </footer>
      </section>
    </div>
  ), document.body);
}

function getRelationForeignKey(product, relationName) {
  const relationToken = relationName === "areas" ? "area" : "proveedor";
  return Object.keys(product).find((column) => {
    const normalizedColumn = column.toLowerCase().replace(/[^a-z0-9]/g, "");
    return normalizedColumn.includes(relationToken)
      && normalizedColumn.includes("id")
      && !product[column]?.nombre;
  });
}

function getIdColumn(record) {
  if (!record) return undefined;
  const columns = Object.keys(record);
  return columns.find((column) => column.toLowerCase() === "id")
    || columns.find((column) => /^id[_a-z]/i.test(column))
    || columns.find((column) => /[_a-z]id$/i.test(column));
}

// ---------- Inventario ----------
function Inventory({ data }) {
  const [productos, setProductos] = useState([]);
  const [areas, setAreas] = useState([]);
  const [proveedores, setProveedores] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);
  const [saveError, setSaveError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [usingLocalData, setUsingLocalData] = useState(false);
  const [editing, setEditing] = useState(null);
  const cancelEditing = useCallback(() => {
    setEditing(null);
    setSaveError(null);
  }, []);

  useEffect(() => {
    if (data.isDemo) {
      setUsingLocalData(true);
      setCargando(false);
      setError(null);
      setEditing(null);
      return;
    }

    if (!supabase) {
      setUsingLocalData(true);
      setCargando(false);
      return;
    }

    setUsingLocalData(false);

    async function cargarProductos() {
      setCargando(true);
      try {
        const [productosResult, areasResult, proveedoresResult] = await Promise.all([
          supabase
            .from("productos")
            .select("*, areas(*), proveedores(*)")
            .order("Nombre_producto", { ascending: true }),
          supabase.from("areas").select("*"),
          supabase.from("proveedores").select("*"),
        ]);

        const loadError = productosResult.error || areasResult.error || proveedoresResult.error;
        if (loadError) {
          setError(loadError.message);
        } else {
          setProductos(productosResult.data || []);
          setAreas(areasResult.data || []);
          setProveedores(proveedoresResult.data || []);
        }
      } catch (loadError) {
        setError(loadError instanceof Error ? loadError.message : "No se pudo cargar el inventario.");
      } finally {
        setCargando(false);
      }
    }
    cargarProductos();
  }, [data.isDemo]);

  async function guardarCambios(updates) {
    setSaving(true);
    setSaveError(null);
    try {
      const { data: updatedProduct, error: updateError } = await supabase
        .from("productos")
        .update(updates)
        .eq("ID", editing.ID)
        .select("*, areas(*), proveedores(*)")
        .single();

      if (updateError) {
        setSaveError(updateError.message);
        return;
      }

      setProductos((current) => current.map((product) => (
        product.ID === updatedProduct.ID ? updatedProduct : product
      )));
      setEditing(null);
    } catch (updateError) {
      setSaveError(updateError instanceof Error ? updateError.message : "No se pudieron guardar los cambios.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      {cargando ? (
        <div style={{ color: "#7C948A", padding: 40, textAlign: "center" }}>
          Cargando inventario de Supabase...
        </div>
      ) : error ? (
        <div style={{ color: "#E2705C", padding: 20 }}>Error: {error}</div>
      ) : data.isDemo || usingLocalData ? (
        <div className="flex flex-col gap-3">
          {!data.isDemo && (
            <div className="cn-demo-notice">
              <span>Vista local. Configura Supabase para cargar el inventario de tu negocio.</span>
            </div>
          )}
          <div className="cn-card p-2">
            {data.products.length === 0 ? (
              <div style={{ color: "#7C948A", fontSize: 13, padding: "30px 10px", textAlign: "center" }}>
                No hay productos guardados en este navegador.
              </div>
            ) : (
              <div className="cn-scroll" style={{ overflowX: "auto" }}>
                <table className="cn-table">
                  <thead>
                    <tr><th>Nombre</th><th>Categoría</th><th>Proveedor</th><th>Stock</th><th>Mínimo</th><th>Costo</th><th>Venta</th></tr>
                  </thead>
                  <tbody>
                    {data.products.map((p) => (
                      <tr key={p.id} className="cn-row">
                        <td style={{ fontWeight: 600 }}>{p.name}</td>
                        <td style={{ color: "#A9BDB4" }}>{p.category || "Sin categoría"}</td>
                        <td style={{ color: "#A9BDB4" }}>{p.supplier || "Sin proveedor"}</td>
                        <td className="cn-mono">{p.stock}</td>
                        <td className="cn-mono" style={{ color: "#7C948A" }}>{p.minStock}</td>
                        <td className="cn-mono">{fmt(p.costPrice)}</td>
                        <td className="cn-mono" style={{ color: "#8fbf9f" }}>{fmt(p.salePrice)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      ) : (
        <>
        {editing && (() => {
          const areaForeignKey = getRelationForeignKey(editing, "areas");
          const proveedorForeignKey = getRelationForeignKey(editing, "proveedores");
          const areaIdColumn = getIdColumn(areas[0] || editing.areas);
          const proveedorIdColumn = getIdColumn(proveedores[0] || editing.proveedores);
          if (!areaForeignKey || !proveedorForeignKey || !areaIdColumn || !proveedorIdColumn) {
            return <div role="alert" style={{ color: "#E2705C", padding: 20 }}>No se pudieron identificar las referencias de área y proveedor en la base de datos.</div>;
          }
          return (
            <ProductForm
              initial={editing}
              areas={areas}
              proveedores={proveedores}
              areaForeignKey={areaForeignKey}
              proveedorForeignKey={proveedorForeignKey}
              areaIdColumn={areaIdColumn}
              proveedorIdColumn={proveedorIdColumn}
              onSave={guardarCambios}
              onCancel={cancelEditing}
              saving={saving}
              error={saveError}
            />
          );
        })()}
        <div className="cn-card p-2">
          {productos.length === 0 ? (
            <div style={{ color: "#7C948A", fontSize: 13, padding: "30px 10px", textAlign: "center"
            }}>
              No hay productos registrados en Supabase todavia.
            </div>
          ) : (
            <div className="cn-scroll" style={{ overflowX: "auto" }}>
              <table className="cn-table">
                <thead>
                  <tr>
                    <th>Nombre</th>
                    <th>Area</th>
                    <th>Proveedor</th>
                    <th>Stock</th>
                    <th>Minimo</th>
                    <th>Costo</th>
                    <th>Venta</th>
                    <th>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {productos.map((p) => (
                    <tr key={p.ID} className="cn-row">
                      <td style={{ fontWeight: 600 }}>{p.Nombre_producto}</td>
                      <td style={{ color: "#A9BDB4" }}>{p.areas?.nombre || "Sin área"}</td>
                      <td style={{ color: "#A9BDB4" }}>{p.proveedores?.nombre || "Sin proveedor"}</td>
                      <td className="cn-mono">{p.stock_actual}</td>
                      <td className="cn-mono" style={{ color: "#7C948A" }}>{p.stock_minimo}</td>
                      <td className="cn-mono">{fmt(p.precio_costo)}</td>
                      <td className="cn-mono" style={{ color: "#8fbf9f" }}>{fmt(p.precio_venta)}</td>
                      <td>
                        <button
                          type="button"
                          className="cn-btn cn-btn-outline"
                          aria-label={`Editar ${p.Nombre_producto}`}
                          onClick={() => { setEditing(p); setSaveError(null); }}
                        >
                          <Pencil size={14} /> Editar
                        </button>
                      </td>
                    </tr>

                  ))}
               </tbody>
              </table>
            </div>
                )}
        </div>
        </>
      )}
    </div>
  );
}

// ---------- Movimientos ----------
function Movements({ data, persist }) {
  const [mode, setMode] = useState(null); // 'venta' | 'compra' | 'gasto'
  const [productId, setProductId] = useState("");
  const [qty, setQty] = useState(1);
  const [price, setPrice] = useState(0);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");

  const product = data.products.find((p) => p.id === productId);

  const openMode = (m) => {
    setMode(m);
    setError("");
    setNote("");
    setQty(1);
    setProductId("");
    setPrice(0);
  };

  useEffect(() => {
    if (product && mode === "venta") setPrice(product.salePrice);
    if (product && mode === "compra") setPrice(product.costPrice);
  }, [productId, mode]); // eslint-disable-line

  const submit = () => {
    if (mode === "gasto") {
      if (!note.trim() || !price) { setError("Agrega una descripción y un monto."); return; }
      const t = { id: uid(), date: new Date().toISOString(), type: "gasto", productId: null, productName: note, quantity: null, unitPrice: null, total: Number(price), note };
      persist({ ...data, transactions: [t, ...data.transactions] });
      setMode(null);
      return;
    }
    if (!product) { setError("Selecciona un producto."); return; }
    if (mode === "venta" && qty > product.stock) { setError(`Solo hay ${product.stock} unidades en stock.`); return; }

    const total = qty * price;
    const t = { id: uid(), date: new Date().toISOString(), type: mode, productId: product.id, productName: product.name, quantity: Number(qty), unitPrice: Number(price), total, note };
    const stockDelta = mode === "venta" ? -qty : qty;
    const nextProducts = data.products.map((p) => (p.id === product.id ? { ...p, stock: p.stock + stockDelta } : p));
    persist({ ...data, products: nextProducts, transactions: [t, ...data.transactions] });
    setMode(null);
  };

  return (
    <div>
      <div className="cn-display mb-4" style={{ fontSize: 20, fontWeight: 600 }}>Ventas y compras</div>

      <div className="flex gap-2 mb-4">
        <button className="cn-btn cn-btn-amber" onClick={() => openMode("venta")}><ShoppingCart size={15} /> Registrar venta</button>
        <button className="cn-btn cn-btn-outline" onClick={() => openMode("compra")}><PackagePlus size={15} /> Registrar compra / restock</button>
        <button className="cn-btn cn-btn-outline" onClick={() => openMode("gasto")}><PackageMinus size={15} /> Registrar gasto general</button>
      </div>

      {mode && (
        <div className="cn-card-raised p-4 mb-5">
          {mode !== "gasto" ? (
            <div className="grid gap-3" style={{ gridTemplateColumns: "2fr 1fr 1fr" }}>
              <Field label="Producto">
                <select className="cn-input" value={productId} onChange={(e) => setProductId(e.target.value)}>
                  <option value="">Selecciona un producto...</option>
                  {data.products.map((p) => (
                    <option key={p.id} value={p.id}>{p.name} (stock: {p.stock})</option>
                  ))}
                </select>
              </Field>
              <Field label="Cantidad">
                <input type="number" min={1} className="cn-input" value={qty} onChange={(e) => setQty(Number(e.target.value))} />
              </Field>
              <Field label={mode === "venta" ? "Precio unitario" : "Costo unitario"}>
                <input type="number" className="cn-input" value={price} onChange={(e) => setPrice(Number(e.target.value))} />
              </Field>
              <div style={{ gridColumn: "1 / -1" }}>
                <Field label="Nota (opcional)">
                  <input className="cn-input" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Ej. Venta a cliente frecuente" />
                </Field>
              </div>
              <div className="cn-mono" style={{ color: "#8FBF9F", gridColumn: "1 / -1" }}>
                Total: {fmt(qty * price)}
              </div>
            </div>
          ) : (
            <div className="grid gap-3" style={{ gridTemplateColumns: "2fr 1fr" }}>
              <Field label="Descripción del gasto">
                <input className="cn-input" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Ej. Renta del local, luz, gasolina..." />
              </Field>
              <Field label="Monto">
                <input type="number" className="cn-input" value={price} onChange={(e) => setPrice(Number(e.target.value))} />
              </Field>
            </div>
          )}
          {error && <div style={{ color: "#E2705C", fontSize: 13, marginTop: 10 }}>{error}</div>}
          <div className="flex gap-2 mt-4">
            <button className="cn-btn cn-btn-amber" onClick={submit}><Check size={15} /> Confirmar</button>
            <button className="cn-btn cn-btn-ghost" onClick={() => setMode(null)}>Cancelar</button>
          </div>
        </div>
      )}

      <div className="cn-card p-2">
        {data.transactions.length === 0 ? (
          <div style={{ color: "#7C948A", fontSize: 13, padding: "30px 10px", textAlign: "center" }}>Sin movimientos registrados aún.</div>
        ) : (
          <div className="cn-scroll" style={{ overflowX: "auto" }}>
            <table className="cn-table">
              <thead><tr><th>Fecha</th><th>Tipo</th><th>Detalle</th><th>Cantidad</th><th>Total</th></tr></thead>
              <tbody>
                {data.transactions.map((t) => (
                  <tr key={t.id} className="cn-row">
                    <td style={{ color: "#A9BDB4" }}>{fmtDate(t.date)}</td>
                    <td><Badge kind={t.type}>{t.type === "venta" ? "Venta" : t.type === "compra" ? "Compra" : "Gasto"}</Badge></td>
                    <td>{t.productName}{t.note ? ` — ${t.note}` : ""}</td>
                    <td className="cn-mono">{t.quantity ?? "—"}</td>
                    <td className="cn-mono" style={{ color: t.type === "venta" ? "#8FBF9F" : "#E2705C" }}>
                      {t.type === "venta" ? "+" : "-"}{fmt(t.total)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

// ---------- Ranking ----------
function Ranking({ data }) {
  const stats = useMemo(() => {
    const map = {};
    data.products.forEach((p) => { map[p.id] = { name: p.name, qty: 0, revenue: 0 }; });
    data.transactions.filter((t) => t.type === "venta").forEach((t) => {
      if (!map[t.productId]) map[t.productId] = { name: t.productName, qty: 0, revenue: 0 };
      map[t.productId].qty += t.quantity;
      map[t.productId].revenue += t.total;
    });
    return Object.values(map).sort((a, b) => b.qty - a.qty);
  }, [data]);

  const sinMovimiento = stats.filter((s) => s.qty === 0);
  const top = stats.filter((s) => s.qty > 0);

  return (
    <div>
      <div className="cn-display mb-4" style={{ fontSize: 20, fontWeight: 600 }}>Ranking de productos</div>

      <div className="cn-card p-4 mb-5">
        <div className="cn-label mb-2">Más vendidos</div>
        {top.length === 0 ? (
          <div style={{ color: "#7C948A", fontSize: 13 }}>Registra ventas para generar el ranking.</div>
        ) : (
          <div style={{ width: "100%", height: Math.max(180, top.length * 36) }}>
            <ResponsiveContainer>
              <BarChart data={top} layout="vertical" margin={{ left: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                <XAxis type="number" stroke="#7C948A" fontSize={11} />
                <YAxis type="category" dataKey="name" stroke="#A9BDB4" fontSize={12} width={140} />
                <Tooltip contentStyle={{ background: "#1B332C", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 8, fontSize: 12 }} />
                <Bar dataKey="qty" name="Unidades vendidas" fill="#E3A542" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      <div className="cn-card p-4">
        <div className="cn-label mb-2">Sin movimiento (candidatos a revisar)</div>
        {sinMovimiento.length === 0 ? (
          <div style={{ color: "#7C948A", fontSize: 13 }}>Todos tus productos ya tienen ventas registradas.</div>
        ) : (
          <ul style={{ fontSize: 13.5, display: "flex", flexDirection: "column", gap: 6 }}>
            {sinMovimiento.map((s, i) => <li key={i} style={{ color: "#A9BDB4" }}>• {s.name}</li>)}
          </ul>
        )}
      </div>
    </div>
  );
}

// ---------- Pedidos a proveedores ----------
function Orders({ data, persist }) {
  const [creating, setCreating] = useState(null); // product being ordered
  const [qty, setQty] = useState(1);
  const [supplier, setSupplier] = useState("");

  const suggestions = data.products.filter((p) => stockStatus(p).key !== "ok");

  const startOrder = (p) => {
    setCreating(p);
    setSupplier(p.supplier || "");
    setQty(Math.max(p.minStock * 2 - p.stock, p.minStock || 1));
  };

  const confirmOrder = () => {
    const order = {
      id: uid(), date: new Date().toISOString(), productId: creating.id, productName: creating.name,
      supplier: supplier || "Sin especificar", quantity: Number(qty), status: "pendiente",
    };
    persist({ ...data, orders: [order, ...data.orders] });
    setCreating(null);
  };

  const markReceived = (order) => {
    const product = data.products.find((p) => p.id === order.productId);
    const nextProducts = product
      ? data.products.map((p) => (p.id === product.id ? { ...p, stock: p.stock + order.quantity } : p))
      : data.products;
    const transaction = product
      ? { id: uid(), date: new Date().toISOString(), type: "compra", productId: product.id, productName: product.name, quantity: order.quantity, unitPrice: product.costPrice, total: order.quantity * product.costPrice, note: `Pedido recibido de ${order.supplier}` }
      : null;
    persist({
      ...data,
      products: nextProducts,
      transactions: transaction ? [transaction, ...data.transactions] : data.transactions,
      orders: data.orders.map((o) => (o.id === order.id ? { ...o, status: "recibido" } : o)),
    });
  };

  const removeOrder = (id) => persist({ ...data, orders: data.orders.filter((o) => o.id !== id) });

  return (
    <div>
      <div className="cn-display mb-4" style={{ fontSize: 20, fontWeight: 600 }}>Pedidos a proveedores</div>

      <div className="cn-card p-4 mb-5">
        <div className="cn-label mb-2">Sugerencias por stock bajo o agotado</div>
        {suggestions.length === 0 ? (
          <div style={{ color: "#7C948A", fontSize: 13 }}>No hay productos que necesiten reabastecerse por ahora.</div>
        ) : (
          <div className="flex flex-col gap-2">
            {suggestions.map((p) => {
              const st = stockStatus(p);
              return (
                <div key={p.id} className="flex items-center justify-between" style={{ fontSize: 13.5 }}>
                  <div className="flex items-center gap-2">
                    <Badge kind={st.key}>{st.label}</Badge>
                    <span>{p.name}</span>
                    <span className="cn-mono" style={{ color: "#7C948A" }}>({p.stock} u.)</span>
                  </div>
                  <button className="cn-btn cn-btn-outline" style={{ padding: "5px 10px", fontSize: 12.5 }} onClick={() => startOrder(p)}>
                    <Truck size={13} /> Crear pedido
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {creating && (
        <div className="cn-card-raised p-4 mb-5">
          <div className="cn-label mb-2">Nuevo pedido — {creating.name}</div>
          <div className="grid gap-3" style={{ gridTemplateColumns: "1fr 1fr" }}>
            <Field label="Proveedor">
              <input className="cn-input" value={supplier} onChange={(e) => setSupplier(e.target.value)} placeholder="Nombre del proveedor" />
            </Field>
            <Field label="Cantidad a pedir">
              <input type="number" className="cn-input" value={qty} onChange={(e) => setQty(Number(e.target.value))} />
            </Field>
          </div>
          <div className="flex gap-2 mt-4">
            <button className="cn-btn cn-btn-amber" onClick={confirmOrder}><Check size={15} /> Guardar pedido</button>
            <button className="cn-btn cn-btn-ghost" onClick={() => setCreating(null)}>Cancelar</button>
          </div>
        </div>
      )}

      <div className="cn-card p-2">
        {data.orders.length === 0 ? (
          <div style={{ color: "#7C948A", fontSize: 13, padding: "30px 10px", textAlign: "center" }}>Aún no has creado pedidos a proveedores.</div>
        ) : (
          <table className="cn-table">
            <thead><tr><th>Fecha</th><th>Producto</th><th>Proveedor</th><th>Cantidad</th><th>Estado</th><th></th></tr></thead>
            <tbody>
              {data.orders.map((o) => (
                <tr key={o.id} className="cn-row">
                  <td style={{ color: "#A9BDB4" }}>{fmtDate(o.date)}</td>
                  <td>{o.productName}</td>
                  <td>{o.supplier}</td>
                  <td className="cn-mono">{o.quantity}</td>
                  <td>
                    <span className="cn-badge" style={{ background: o.status === "pendiente" ? "rgba(227,165,66,0.18)" : "rgba(143,191,159,0.18)", color: o.status === "pendiente" ? "#E3A542" : "#8FBF9F" }}>
                      {o.status === "pendiente" ? "Pendiente" : "Recibido"}
                    </span>
                  </td>
                  <td>
                    <div className="flex gap-1">
                      {o.status === "pendiente" && (
                        <button className="cn-btn cn-btn-outline" style={{ padding: "5px 8px", fontSize: 12 }} onClick={() => markReceived(o)}>
                          <Check size={13} /> Recibido
                        </button>
                      )}
                      <button className="cn-btn cn-btn-danger" style={{ padding: 6 }} onClick={() => removeOrder(o.id)}>
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

// ---------- App ----------
export default function App() {
  const { data, persist, loaded } = useStore();
  const [tab, setTab] = useState("dashboard");
  const [demoMode, setDemoMode] = useState(false);
  const [demoData, setDemoData] = useState(createDemoData);
  const visibleData = demoMode ? demoData : data;
  const persistVisibleData = demoMode
    ? (next) => setDemoData({ ...next, isDemo: true })
    : persist;

  const tabs = [
    { key: "dashboard", label: "Dashboard", icon: <LayoutDashboard size={15} /> },
    { key: "inventario", label: "Inventario", icon: <Package size={15} /> },
    { key: "movimientos", label: "Ventas y compras", icon: <ArrowLeftRight size={15} /> },
    { key: "ranking", label: "Ranking", icon: <Trophy size={15} /> },
    { key: "pedidos", label: "Pedidos", icon: <Truck size={15} /> },
  ];

  return (
    <div className="cn-root p-5" style={{ minHeight: "100vh" }}>
      <style>{CSS}</style>
      <link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,700&family=Inter:wght@400;500;600;700&family=IBM+Plex+Mono:wght@500;600&display=swap" rel="stylesheet" />

      <header className="cn-header">
        <div className="cn-brand-mark">
          <ClipboardList size={20} color="#4DE3FF" />
        </div>
        <div className="cn-header-copy">
          <div className="cn-title">Control del negocio</div>
          <div className="cn-subtitle">Inventario, ventas, gastos y pedidos en un solo lugar</div>
        </div>
      </header>

      <div className="cn-demo-notice cn-demo-mode-notice" role={demoMode ? "status" : undefined}>
        <span>
          {demoMode
            ? "Modo demostración activo: estos datos son ficticios y no modifican tu base de datos."
            : "¿Quieres mostrar cómo funciona la app? Prueba con datos ficticios de demostración."}
        </span>
        <button
          type="button"
          className={`cn-btn ${demoMode ? "cn-btn-outline" : "cn-btn-amber"}`}
          aria-pressed={demoMode}
          onClick={() => {
            if (!demoMode) setDemoData(createDemoData());
            setDemoMode((enabled) => !enabled);
          }}
        >
          {demoMode ? <><X size={15} /> Salir de demostración</> : <><Play size={15} /> Cargar datos ficticios</>}
        </button>
      </div>

      <nav className="cn-nav cn-scroll" aria-label="Secciones del negocio">
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            className={`cn-tab ${tab === t.key ? "cn-tab-active" : ""}`}
            aria-current={tab === t.key ? "page" : undefined}
            onClick={() => setTab(t.key)}
          >
            {t.icon} {t.label}
          </button>
        ))}
      </nav>

      <main className="cn-view" key={tab}>
        {!loaded ? (
          <div style={{ color: "#7C948A", padding: 40, textAlign: "center" }}>Cargando información del negocio...</div>
        ) : (
          <>
            {tab === "dashboard" && <Dashboard data={visibleData} />}
            {tab === "inventario" && <Inventory data={visibleData} persist={persistVisibleData} />}
            {tab === "movimientos" && <Movements data={visibleData} persist={persistVisibleData} />}
            {tab === "ranking" && <Ranking data={visibleData} />}
            {tab === "pedidos" && <Orders data={visibleData} persist={persistVisibleData} />}
          </>
        )}
      </main>
    </div>
  );
}