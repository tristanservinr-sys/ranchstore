# UP Store - PRD

## Resumen
Marketplace agrícola México con 3 roles (comprador/vendedor/admin), IA Vega (Claude Sonnet 4.5), pedidos con código de entrega, comisión 6%, chat en tiempo real (WebSocket), GPS de domicilios.

## Stack
- Backend: FastAPI + MongoDB + JWT + WebSocket + emergentintegrations
- Frontend: Expo Router + React Native + expo-image + expo-location

## Features (MVP)
- Auth multi-rol con seller approval workflow
- 8 productos demo sembrados (semillas, fertilizantes, agroquímicos, cosecha)
- Carrito + checkout con tarjeta MOCK / efectivo
- Pedido: pendiente→aceptado→preparando→enviado→entregado (con código 6 dígitos)
- Vega AI streaming (Claude Sonnet 4.5) con contexto de catálogo/ventas
- Comparador hasta 3 productos
- Necesario (wishlist)
- Chat WS comprador↔vendedor
- Reviews 1-5 estrellas
- Dashboard vendedor con ingresos y comisión
- Dashboard admin con GMV/comisiones y aprobación de vendedores
- Domicilios con captura GPS

## Smart Business Enhancement
- Comisión automática 6% por venta calculada en backend
- Vega como diferenciador AgriTech para retención/recomendaciones cruzadas

## NO MOCKED (real)
- Vega IA: Claude Sonnet 4.5 vía Emergent LLM Key (real streaming)
- Auth: JWT real con bcrypt
- WebSocket chat: real
- GPS: real con expo-location

## MOCKED
- Pagos con tarjeta: solo se guarda payment_method, sin Stripe (decisión del usuario)
