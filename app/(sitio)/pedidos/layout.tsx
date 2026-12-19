/** El slot @modal muestra "Hacer un pedido" sobre la lista cuando se navega desde /pedidos. */
export default function LayoutPedidos({ children, modal }: LayoutProps<"/pedidos">) {
  return (
    <>
      {children}
      {modal}
    </>
  );
}
