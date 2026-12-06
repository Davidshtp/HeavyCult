"use client";

import { useEffect, useRef, useState } from "react";
import { listarProductos, obtenerProducto } from "@/lib/dashboard-api";
import { ApiClientError } from "@/lib/api";
import { useDropiBuyerProfile } from "./use-dropi-buyer-profile";
import type { Producto } from "@/lib/types";
import {
  listDropiDepartments,
  quoteDropi,
  listDropiCities,
  submitDropi,
  type DropiCity,
  type DropiDepartment,
  type ShippingQuote,
  type Submission,
} from "@/lib/dropi-api";

const pendingKey = "heavycult.pending-order";
const errorMessage = (error: unknown) =>
  error instanceof Error
    ? error.message
    : "No se pudo completar la consulta. Intenta nuevamente.";

export function useDropiCheckout(
  initialId: string | null,
  conversationId: string | null = null,
) {
  const [step, setStep] = useState(0);
  const [products, setProducts] = useState<Producto[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [initialLoading, setInitialLoading] = useState(Boolean(initialId));
  const [product, setProduct] = useState<Producto | null>(null);
  const [variantId, setVariantId] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [price, setPrice] = useState("");
  const [name, setName] = useState("");
  const [surname, setSurname] = useState("");
  const [phone, setPhone] = useState("");
  const buyerProfile = useDropiBuyerProfile(phone);
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState("");
  const [departments, setDepartments] = useState<DropiDepartment[]>([]);
  const [departmentId, setDepartmentId] = useState("");
  const [departmentLoading, setDepartmentLoading] = useState(false);
  const [departmentError, setDepartmentError] = useState("");
  const [cities, setCities] = useState<DropiCity[]>([]);
  const [citiesLoading, setCitiesLoading] = useState(false);
  const [citiesError, setCitiesError] = useState("");
  const [citiesReload, setCitiesReload] = useState(0);
  const [city, setCity] = useState<DropiCity | null>(null);
  const [cash, setCash] = useState(true);
  const [priceConfirmed, setPriceConfirmed] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [quote, setQuote] = useState<ShippingQuote | null>(null);
  const [carrierId, setCarrierId] = useState("");
  const [submission, setSubmission] = useState<Submission | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [resumeQuoteId, setResumeQuoteId] = useState<string | null>(null);
  const [now, setNow] = useState(Date.now());
  const actionRunning = useRef(false);
  const variant = product?.variantes.find(
    (item) => item.id_variante === variantId,
  );
  const department = departments.find(
    (item) => String(item.id) === departmentId,
  );
  const locked =
    busy ||
    buyerProfile.loading ||
    initialLoading ||
    Boolean(submission) ||
    Boolean(resumeQuoteId);

  useEffect(() => {
    if (!initialId) return;
    let active = true;
    void obtenerProducto(initialId)
      .then((value) => {
        if (active) setProduct(value);
      })
      .catch((e: unknown) => {
        if (active) setError(errorMessage(e));
      })
      .finally(() => {
        if (active) setInitialLoading(false);
      });
    return () => {
      active = false;
    };
  }, [initialId]);
  useEffect(() => {
    let active = true;
    setLoading(true);
    const timer = setTimeout(() => {
      void listarProductos({ buscar: search, porPagina: 20, estado: "ACTIVE" })
        .then((value) => {
          if (active) setProducts(value.productos);
        })
        .catch((e: unknown) => {
          if (active) setError(errorMessage(e));
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }, 300);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [search]);
  useEffect(() => {
    setQuote(null);
    setCarrierId("");
    setConfirmed(false);
  }, [
    product,
    variantId,
    quantity,
    price,
    name,
    surname,
    phone,
    email,
    address,
    city,
    departmentId,
    cash,
    priceConfirmed,
  ]);
  useEffect(() => {
    try {
      setResumeQuoteId(sessionStorage.getItem(pendingKey));
    } catch {
      setError(
        "Habilita el almacenamiento de esta pestaña para poder registrar el pedido.",
      );
    }
  }, []);
  useEffect(() => {
    if (!quote) return;
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [quote]);
  const expired = Boolean(quote && now >= Date.parse(quote.expires_at));

  useEffect(() => {
    let active = true;
    setCities([]);
    setCity(null);
    setCitiesError("");
    setCitiesLoading(Boolean(departmentId));
    if (departmentId) {
      void listDropiCities(departmentId)
        .then((items) => {
          if (active) setCities(items);
        })
        .catch((e: unknown) => {
          if (active) setCitiesError(errorMessage(e));
        })
        .finally(() => {
          if (active) setCitiesLoading(false);
        });
    }
    return () => {
      active = false;
    };
  }, [departmentId, citiesReload]);

  async function loadDepartments() {
    setDepartmentLoading(true);
    setDepartmentError("");
    try {
      setDepartments(
        (await listDropiDepartments())
          .filter((item) => item.country_id === 1)
          .sort((a, b) => a.name.localeCompare(b.name, "es")),
      );
    } catch (e) {
      setDepartmentError(errorMessage(e));
    } finally {
      setDepartmentLoading(false);
    }
  }
  function chooseProduct(id: string) {
    setProduct(products.find((item) => item.id_producto === id) ?? null);
    setVariantId("");
    setPrice("");
    setQuantity("1");
    setPriceConfirmed(false);
    setError("");
  }
  function chooseVariant(id: string) {
    setVariantId(id);
    setPrice(
      String(
        product?.variantes.find((item) => item.id_variante === id)?.precio ??
          "",
      ),
    );
    setPriceConfirmed(false);
  }
  function chooseDepartment(id: string) {
    setDepartmentId(id);
    setCity(null);
    setCities([]);
    setCitiesError("");
  }
  function retryCities() {
    setCitiesReload((value) => value + 1);
  }
  function validate(stage: number): string | null {
    if (stage === 0) {
      if (!product || product.estado !== "ACTIVE" || !variant)
        return "Selecciona un producto activo y su variante.";
      if (
        !Number.isInteger(Number(quantity)) ||
        Number(quantity) < 1 ||
        Number(quantity) > 100
      )
        return "La cantidad debe ser un entero entre 1 y 100.";
      if (
        !price.trim() ||
        !Number.isFinite(Number(price)) ||
        Number(price) < 0 ||
        Number(price) > 1e9 ||
        Math.abs(Number(price) * 100 - Math.round(Number(price) * 100)) >
          0.00001
      )
        return "Indica un precio de venta válido en COP, con máximo dos decimales.";
      if (!priceConfirmed)
        return "Confirma el precio de venta en COP para continuar.";
    }
    if (stage === 1) {
      if (!name.trim() || !surname.trim())
        return "Completa el nombre y apellido del destinatario.";
      if (!/^\+?\d{7,15}$/.test(phone.trim()))
        return "El teléfono debe tener entre 7 y 15 dígitos, sin espacios.";
      if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()))
        return "Revisa el correo electrónico.";
    }
    if (stage === 2) {
      if (!department || !city || city.department_id !== department.id)
        return "Selecciona el departamento y una ciudad de Dropi.";
      if (address.trim().length < 8)
        return "Escribe la dirección completa (mínimo 8 caracteres).";
    }
    return null;
  }
  function next() {
    const message = validate(step);
    if (message) {
      setError(message);
      return;
    }
    if (step === 2 && (!quote || !carrierId || expired)) {
      setError("Cotiza el flete y selecciona una transportadora vigente.");
      return;
    }
    setError("");
    setStep(Math.min(3, step + 1));
    if (step === 1 && !departments.length && !departmentLoading)
      void loadDepartments();
  }
  function back(target = step - 1) {
    setStep(Math.max(0, target));
    setError("");
    setConfirmed(false);
  }
  async function requestQuote() {
    if (actionRunning.current) return;
    const message = [0, 1, 2].map(validate).find(Boolean);
    if (message || !product || !city || !department) {
      setError(message ?? "Completa los datos del pedido.");
      return;
    }
    actionRunning.current = true;
    setBusy(true);
    setError("");
    setQuote(null);
    setCarrierId("");
    setConfirmed(false);
    try {
      const result = await quoteDropi({
        ...(conversationId ? { conversation_id: Number(conversationId) } : {}),
        customer: {
          name: name.trim(),
          surname: surname.trim(),
          phone: phone.trim(),
          ...(email.trim() ? { email: email.trim() } : {}),
        },
        address: address.trim(),
        city_name: city.name,
        city_id: city.id,
        department_id: department.id,
        cash_on_delivery: cash,
        prices_confirmed: true,
        items: [
          {
            product_id: product.id_producto,
            variant_id: variantId,
            quantity: Number(quantity),
            price: Number(price),
          },
        ],
      });
      const options = [...result.options].sort(
        (a, b) => a.shipping_cost - b.shipping_cost || a.id - b.id,
      );
      setQuote({ ...result, options });
      setCarrierId(options.length ? String(options[0].id) : "");
      setNow(Date.now());
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      actionRunning.current = false;
      setBusy(false);
    }
  }
  const carrier = quote?.options.find((item) => String(item.id) === carrierId);
  const subtotal =
    variant &&
    price.trim() &&
    Number.isFinite(Number(price)) &&
    Number(quantity) > 0
      ? (Math.round(Number(price) * 100) * Number(quantity)) / 100
      : null;
  const productCost = quote
    ? quote.product_cost
    : variant?.costo != null
      ? (Math.round(variant.costo * 100) * Number(quantity)) / 100
      : null;
  const total =
    quote && carrier
      ? quote.subtotal
      : null;
  const estimatedProfit =
    total !== null && productCost !== null && carrier
      ? (Math.round(total * 100) -
          Math.round(productCost * 100) -
          Math.round(carrier.shipping_cost * 100)) / 100
      : null;
  async function submit() {
    if (
      !quote ||
      !carrier ||
      total === null ||
      !confirmed ||
      locked ||
      actionRunning.current
    )
      return;
    if (Date.now() >= Date.parse(quote.expires_at)) {
      setError(
        "La cotización expiró. Vuelve a la entrega y cotiza nuevamente.",
      );
      return;
    }
    actionRunning.current = true;
    setBusy(true);
    setError("");
    try {
      sessionStorage.setItem(pendingKey, quote.id);
    } catch {
      actionRunning.current = false;
      setBusy(false);
      setError(
        "No se pudo guardar la referencia del intento. Habilita el almacenamiento de esta pestaña.",
      );
      return;
    }
    try {
      setSubmission(await submitDropi(quote, carrier.id, total));
      setResumeQuoteId(quote.id);
    } catch (e) {
      setError(errorMessage(e));
      if (e instanceof ApiClientError && [400, 404].includes(e.statusCode)) {
        // These rejections happen before the backend persists/sends an attempt.
        sessionStorage.removeItem(pendingKey);
        setQuote(null);
        setCarrierId("");
        setConfirmed(false);
        setStep(2);
      } else setResumeQuoteId(quote.id);
    } finally {
      actionRunning.current = false;
      setBusy(false);
    }
  }
  return {
    step,
    next,
    back,
    products,
    search,
    setSearch,
    loading,
    product,
    variant,
    chooseProduct,
    variantId,
    chooseVariant,
    quantity,
    setQuantity,
    price,
    setPrice,
    name,
    setName,
    surname,
    setSurname,
    phone,
    setPhone,
    buyerProfile,
    email,
    setEmail,
    address,
    setAddress,
    departments,
    departmentId,
    department,
    chooseDepartment,
    departmentLoading,
    departmentError,
    loadDepartments,
    cities,
    citiesLoading,
    citiesError,
    retryCities,
    city,
    setCity,
    cash,
    setCash,
    priceConfirmed,
    setPriceConfirmed,
    confirmed,
    setConfirmed,
    quote,
    expired,
    carrierId,
    setCarrierId,
    carrier,
    subtotal,
    productCost,
    estimatedProfit,
    total,
    requestQuote,
    submit,
    submission,
    resumeQuoteId,
    busy,
    locked,
    error,
  };
}

export type DropiCheckoutState = ReturnType<typeof useDropiCheckout>;
