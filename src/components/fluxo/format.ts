export const brl = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
export const fmtDate = (iso: string) => iso.split("-").reverse().slice(0, 2).join("/");
export const todayISO = () => new Date().toISOString().slice(0, 10);
