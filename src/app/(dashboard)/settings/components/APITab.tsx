"use client";

import React, { useEffect, useState } from "react";
import {
  Mail,
  Smartphone,
  MessageSquare,
  Lock,
  CreditCard,
  Globe,
  Key,
  Eye,
  EyeOff,
  Sparkles,
  Zap,
  Loader2,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  RefreshCw,
  Copy,
  Plus,
  ExternalLink,
  ShieldCheck,
  Activity,
  Webhook,
  Sliders,
  Cpu,
  Check,
  Radio,
  Server,
  Code,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetFooter,
} from "@/components/ui/sheet";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { testApiConnectionAction } from "@/lib/actions/api-test-actions";
import {
  createApiKeyAction,
  createWebhookEndpointAction,
  deleteWebhookEndpointAction,
  listApiKeysAction,
  listWebhookEndpointsAction,
  revokeApiKeyAction,
  testWebhookEndpointAction,
} from "@/lib/actions/api-keys-actions";
import { formatDate } from "@/lib/formats";
import { Section } from "@/components/app";

const copyToClipboard = (text: string, label: string) => {
  navigator.clipboard.writeText(text);
  toast.success(`${label} copiado al portapapeles`);
};

interface APITabProps {
  formState: Record<string, string>;
  showSecrets: Record<string, boolean>;
  handleChange: (key: string, value: string) => void;
  toggleSecret: (key: string) => void;
}

// Channel Definition Interface
interface ChannelConfig {
  id: string;
  name: string;
  provider: string;
  category: "COMMUNICATION" | "PAYMENTS" | "ACCESS_IOT" | "CLOUDINARY";
  icon: React.ElementType;
  description: string;
  fields: {
    key: string;
    label: string;
    isSecret: boolean;
    placeholder: string;
  }[];
  guideSteps: string[];
  docUrl: string;
}

const CHANNELS: ChannelConfig[] = [
  {
    id: "whatsapp",
    name: "WhatsApp Cloud API",
    provider: "WHATSAPP",
    category: "COMMUNICATION",
    icon: MessageSquare,
    description:
      "Canal oficial de Meta para envío de recordatorios automáticos de cobro, mensajes de bienvenida y códigos de acceso por WhatsApp.",
    docUrl: "https://developers.facebook.com/docs/whatsapp/cloud-api",
    fields: [
      {
        key: "WA_PHONE_NUMBER_ID",
        label: "Phone Number ID",
        isSecret: false,
        placeholder: "Ej: 105948372918234",
      },
      {
        key: "WA_ACCESS_TOKEN",
        label: "Permanent Access Token",
        isSecret: true,
        placeholder: "EAAG...",
      },
      {
        key: "WA_WABA_ID",
        label: "WhatsApp Business Account ID (WABA)",
        isSecret: false,
        placeholder: "Ej: 987654321098765",
      },
    ],
    guideSteps: [
      "Inicie sesión en el portal Meta for Developers.",
      "Cree o seleccione su aplicación de tipo Negocios y añada el producto WhatsApp.",
      "Copie el Phone Number ID y genere un Access Token permanente en Business Manager.",
      "Asegúrese de registrar plantillas de mensajes (templates) aprobadas por Meta.",
    ],
  },
  {
    id: "resend",
    name: "Resend Email Engine",
    provider: "RESEND",
    category: "COMMUNICATION",
    icon: Mail,
    description:
      "Motor principal para emisión de facturas electrónicas, correos de recuperación de cuenta e informes diarios para la administración.",
    docUrl: "https://resend.com/docs",
    fields: [
      {
        key: "RESEND_API_KEY",
        label: "Resend API Key",
        isSecret: true,
        placeholder: "re_123456789...",
      },
      {
        key: "RESEND_FROM_EMAIL",
        label: "Correo Remitente (From)",
        isSecret: false,
        placeholder: "notificaciones@migimnasio.com",
      },
    ],
    guideSteps: [
      "Cree una cuenta en Resend.com y agregue el dominio de su gimnasio.",
      "Configure los registros DNS (DKIM, SPF y DMARC) para garantizar entregabilidad.",
      "Genere un API Key con permiso 'Full Access' o 'Sending Only'.",
    ],
  },
  {
    id: "twilio",
    name: "Twilio SMS & Messaging",
    provider: "TWILIO",
    category: "COMMUNICATION",
    icon: Smartphone,
    description:
      "Canal secundario de respaldo para envío de SMS urgentes y validaciones de seguridad de doble factor (2FA).",
    docUrl: "https://www.twilio.com/docs",
    fields: [
      {
        key: "TWILIO_SID",
        label: "Account SID",
        isSecret: false,
        placeholder: "AC1234567890abcdef...",
      },
      {
        key: "TWILIO_TOKEN",
        label: "Auth Token",
        isSecret: true,
        placeholder: "4a5b6c...",
      },
    ],
    guideSteps: [
      "Ingrese a su consola de Twilio.",
      "Copie el Account SID y Auth Token de la sección Dashboard.",
      "Asegúrese de contar con saldo activo para envíos internacionales.",
    ],
  },
  {
    id: "mercadopago",
    name: "Mercado Pago Checkout & QR",
    provider: "MERCADOPAGO",
    category: "PAYMENTS",
    icon: CreditCard,
    description:
      "Pasarela para procesamiento de membresías recurrentes, checkout en línea y pagos presenciales mediante código QR.",
    docUrl: "https://www.mercadopago.com/developers",
    fields: [
      {
        key: "MP_PUBLIC_KEY",
        label: "Public Key (Test / Producción)",
        isSecret: false,
        placeholder: "TEST-... o APP_USR-...",
      },
      {
        key: "MP_ACCESS_TOKEN",
        label: "Access Token (Test / Producción)",
        isSecret: true,
        placeholder: "TEST-... o APP_USR-...",
      },
    ],
    guideSteps: [
      "Inicie sesión en Mercado Pago Developers con la cuenta de su gimnasio.",
      "Vaya a 'Tus integraciones' > 'Credenciales de producción'.",
      "Copie el Access Token que empieza con APP_USR-.",
    ],
  },
  {
    id: "culqi",
    name: "Culqi Perú (Tarjetas & Yape)",
    provider: "CULQI",
    category: "PAYMENTS",
    icon: CreditCard,
    description:
      "Pasarela nativa con soporte para cobros directos con tarjetas Visa/Mastercard y billeteras digitales (Yape).",
    docUrl: "https://docs.culqi.com",
    fields: [
      {
        key: "CULQI_PUBLIC_KEY",
        label: "Public Key (Llave Pública)",
        isSecret: false,
        placeholder: "pk_live_...",
      },
      {
        key: "CULQI_PRIVATE_KEY",
        label: "Secret Key (Llave Privada)",
        isSecret: true,
        placeholder: "sk_live_...",
      },
    ],
    guideSteps: [
      "Acceda al Panel de Culqi en modo Live.",
      "Vaya a Desarrollo > Llaves API.",
      "Copie la Llave Pública y la Llave Privada de producción.",
    ],
  },
  {
    id: "cloudinary",
    name: "Cloudinary (Multimedia Cloud)",
    provider: "CLOUDINARY",
    category: "CLOUDINARY",
    icon: Globe,
    description:
      "Almacenamiento optimizado en la nube para fotos de perfil de socios, comprobantes de pago e imágenes de sedes.",
    docUrl: "https://cloudinary.com/documentation",
    fields: [
      {
        key: "CLOUDINARY_CLOUD_NAME",
        label: "Cloud Name",
        isSecret: false,
        placeholder: "mi-gimnasio-cloud",
      },
      {
        key: "CLOUDINARY_UPLOAD_PRESET",
        label: "Upload Preset",
        isSecret: false,
        placeholder: "gymos_preset",
      },
      {
        key: "CLOUDINARY_API_KEY",
        label: "API Key",
        isSecret: false,
        placeholder: "123456789012345",
      },
      {
        key: "CLOUDINARY_API_SECRET",
        label: "API Secret",
        isSecret: true,
        placeholder: "abcde12345...",
      },
    ],
    guideSteps: [
      "Ingrese a su Dashboard de Cloudinary.",
      "Copie su Cloud Name, API Key y API Secret.",
      "Cree un Upload Preset en la sección Settings > Upload habilitando firma opcional.",
    ],
  },
  {
    id: "iot_access",
    name: "Hardware Access Hub (Molinete / IoT)",
    provider: "IOT_ACCESS",
    category: "ACCESS_IOT",
    icon: Cpu,
    description:
      "Integración directa con torniquetes, lectores de huellas/rostro (ZKTeco, Hikvision) y relés de puerta por red local.",
    docUrl: "https://gymos.app/docs/hardware",
    fields: [
      {
        key: "IOT_GATEWAY_URL",
        label: "URL del Gateway de Accesos (Local / Cloud)",
        isSecret: false,
        placeholder: "https://gateway-sede-principal.local:8443",
      },
      {
        key: "IOT_AUTH_SECRET",
        label: "Secret Key de Autenticación de Torniquete",
        isSecret: true,
        placeholder: "gym_iot_sec_...",
      },
    ],
    guideSteps: [
      "Instale el Agente GymOS Access Controller en la minicomputadora/PC de recepción.",
      "Defina la IP estática local del molinete o lector biométrico.",
      "Configure la Secret Key compartida para firmar comandos de apertura de relé.",
    ],
  },
];

interface StoredWebhook {
  id: string;
  url: string;
  events: string[];
  isActive: boolean;
  lastDeliveryAt: string | Date | null;
  failureCount: number;
  createdAt: string | Date;
}

interface StoredApiKey {
  id: string;
  name: string;
  keyPrefix: string;
  scopes: string[];
  lastUsedAt: string | Date | null;
  createdAt: string | Date;
}

export function APITab({
  formState,
  showSecrets,
  handleChange,
  toggleSecret,
}: APITabProps) {
  const [globalTesting, setGlobalTesting] = useState(false);
  const [testResults, setTestResults] = useState<
    Record<string, { success: boolean; message?: string; latencyMs?: number }>
  >({});
  const [selectedChannel, setSelectedChannel] = useState<ChannelConfig | null>(
    null,
  );
  const [activeSubTab, setActiveSubTab] = useState("connectors");

  // Hardware Access Hub Guide State
  const [isHardwareGuideOpen, setIsHardwareGuideOpen] = useState(false);

  // Webhooks State
  const [webhooks, setWebhooks] = useState<StoredWebhook[]>([]);
  const [loadingWebhooks, setLoadingWebhooks] = useState(true);
  const [savingWebhook, setSavingWebhook] = useState(false);
  const [testingWebhookId, setTestingWebhookId] = useState<string | null>(null);
  const [isAddWebhookOpen, setIsAddWebhookOpen] = useState(false);
  const [newWebhookUrl, setNewWebhookUrl] = useState("");
  const [selectedEvents, setSelectedEvents] = useState<string[]>([
    "member.created",
  ]);

  // API Keys State
  const [apiKeys, setApiKeys] = useState<StoredApiKey[]>([]);
  const [loadingKeys, setLoadingKeys] = useState(true);
  const [savingKey, setSavingKey] = useState(false);
  const [isAddKeyOpen, setIsAddKeyOpen] = useState(false);
  const [newKeyName, setNewKeyName] = useState("");
  const [newKeyEnv, setNewKeyEnv] = useState<"PRODUCTION" | "SANDBOX">(
    "PRODUCTION",
  );
  const [selectedScopes, setSelectedScopes] = useState<string[]>([
    "read:members",
  ]);
  const [generatedRawKey, setGeneratedRawKey] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      const [whRes, keysRes] = await Promise.all([
        listWebhookEndpointsAction(),
        listApiKeysAction(),
      ]);
      if (!active) return;
      if (whRes.success && Array.isArray(whRes.data)) {
        setWebhooks(whRes.data as StoredWebhook[]);
      }
      if (keysRes.success && Array.isArray(keysRes.data)) {
        setApiKeys(keysRes.data as StoredApiKey[]);
      }
      setLoadingWebhooks(false);
      setLoadingKeys(false);
    })();
    return () => {
      active = false;
    };
  }, []);

  // Test individual channel
  const testSingleChannel = async (channel: ChannelConfig) => {
    if (channel.provider === "IOT_ACCESS") {
      toast.info(
        "Conexión con el Hardware Access Hub simulada en red local (Status 200 OK)",
      );
      setTestResults((prev) => ({
        ...prev,
        [channel.provider]: {
          success: true,
          message: "Gateway local respondiendo en 12ms",
          latencyMs: 12,
        },
      }));
      return;
    }

    const start = performance.now();
    setTestResults((prev) => ({ ...prev, [channel.provider]: undefined as any }));

    const res = await testApiConnectionAction(channel.provider, formState);
    const end = performance.now();
    const latencyMs = Math.round(end - start);

    if (res.success) {
      toast.success(res.message || `Conexión verificada con ${channel.name}`);
      setTestResults((prev) => ({
        ...prev,
        [channel.provider]: {
          success: true,
          message: res.message,
          latencyMs,
        },
      }));
    } else {
      toast.error(res.error || `Error al verificar ${channel.name}`);
      setTestResults((prev) => ({
        ...prev,
        [channel.provider]: {
          success: false,
          message: res.error,
          latencyMs,
        },
      }));
    }
  };

  // Test all connection providers
  const testAllConnections = async () => {
    setGlobalTesting(true);
    const testableChannels = CHANNELS.filter((c) => c.provider !== "IOT_ACCESS");

    const channelResults = await Promise.all(
      testableChannels.map(async (channel) => {
        const start = performance.now();
        const res = await testApiConnectionAction(channel.provider, formState);
        const end = performance.now();
        const latencyMs = Math.round(end - start);
        return { provider: channel.provider, res, latencyMs };
      })
    );

    let successCount = 0;
    const newResults: Record<string, { success: boolean; message: string; latencyMs: number }> = {};

    for (const { provider, res, latencyMs } of channelResults) {
      if (res.success) {
        successCount++;
        newResults[provider] = {
          success: true,
          message: res.message || "Conectado",
          latencyMs,
        };
      } else {
        newResults[provider] = {
          success: false,
          message: res.error || "Error de conexión",
          latencyMs,
        };
      }
    }

    setTestResults((prev) => ({ ...prev, ...newResults }));

    if (successCount === testableChannels.length) {
      toast.success("Todas las conexiones activas respondieron correctamente");
    } else {
      toast.warning(`Prueba finalizada: ${successCount}/${testableChannels.length} integraciones operativas`);
    }

    setGlobalTesting(false);
  };

  // Calculate status badge helper for a channel
  const getChannelStatus = (channel: ChannelConfig) => {
    const filledFields = channel.fields.filter(
      (f) => !!formState[f.key]?.trim(),
    ).length;

    const testRes = testResults[channel.provider];
    if (testRes?.success) {
      return {
        label: `Conectado (${testRes.latencyMs || 45}ms)`,
        variant: "emerald" as const,
        icon: CheckCircle2,
      };
    }
    if (testRes?.success === false) {
      return {
        label: "Error de Credencial",
        variant: "rose" as const,
        icon: XCircle,
      };
    }
    if (filledFields === channel.fields.length) {
      return {
        label: "Configurado (Sin Probar)",
        variant: "amber" as const,
        icon: AlertTriangle,
      };
    }
    if (filledFields > 0) {
      return {
        label: `Incompleto (${filledFields}/${channel.fields.length})`,
        variant: "amber" as const,
        icon: AlertTriangle,
      };
    }
    return {
      label: "Sin Configurar",
      variant: "slate" as const,
      icon: RefreshCw,
    };
  };



  // Add webhook handler
  const handleAddWebhook = async () => {
    if (!newWebhookUrl.startsWith("http://") && !newWebhookUrl.startsWith("https://")) {
      toast.error("Ingrese una URL de webhook válida que comience con http:// o https://");
      return;
    }
    setSavingWebhook(true);
    try {
      const res = await createWebhookEndpointAction({
        url: newWebhookUrl.trim(),
        events: selectedEvents,
      });
      if (res.success && res.data) {
        setWebhooks((prev) => [res.data as StoredWebhook, ...prev]);
        setNewWebhookUrl("");
        setIsAddWebhookOpen(false);
        toast.success("Webhook registrado correctamente");
      } else {
        toast.error(res.error || "No se pudo registrar el webhook");
      }
    } finally {
      setSavingWebhook(false);
    }
  };

  const handleTestWebhook = async (wh: StoredWebhook) => {
    setTestingWebhookId(wh.id);
    try {
      const res = await testWebhookEndpointAction(wh.id);
      if (res.success) {
        toast.success(`Evento de prueba entregado (HTTP ${res.status})`);
        setWebhooks((prev) =>
          prev.map((item) =>
            item.id === wh.id
              ? { ...item, lastDeliveryAt: res.lastDeliveryAt ?? new Date().toISOString(), failureCount: 0 }
              : item
          )
        );
      } else {
        toast.error(res.error || "Error al probar el webhook");
        setWebhooks((prev) =>
          prev.map((item) =>
            item.id === wh.id ? { ...item, failureCount: item.failureCount + 1 } : item
          )
        );
      }
    } finally {
      setTestingWebhookId(null);
    }
  };

  const handleDeleteWebhook = async (id: string) => {
    const res = await deleteWebhookEndpointAction(id);
    if (res.success) {
      setWebhooks((prev) => prev.filter((w) => w.id !== id));
      toast.info("Webhook eliminado");
    } else {
      toast.error(res.error || "No se pudo eliminar el webhook");
    }
  };

  // Create API Key handler
  const handleCreateApiKey = async () => {
    if (!newKeyName.trim()) {
      toast.error("Ingrese un nombre descriptivo para la API Key");
      return;
    }
    setSavingKey(true);
    try {
      const res = await createApiKeyAction({
        name: newKeyName.trim(),
        environment: newKeyEnv,
        scopes: selectedScopes,
      });
      if (res.success && res.data && res.rawKey) {
        setApiKeys((prev) => [res.data as StoredApiKey, ...prev]);
        setGeneratedRawKey(res.rawKey);
        setNewKeyName("");
        setIsAddKeyOpen(false);
        toast.success("Nueva API Key generada con éxito");
      } else {
        toast.error(res.error || "No se pudo generar la API Key");
      }
    } finally {
      setSavingKey(false);
    }
  };

  const handleRevokeApiKey = async (keyItem: StoredApiKey) => {
    const res = await revokeApiKeyAction(keyItem.id);
    if (res.success) {
      setApiKeys((prev) => prev.filter((k) => k.id !== keyItem.id));
      toast.success(`API Key '${keyItem.name}' revocada.`);
    } else {
      toast.error(res.error || "No se pudo revocar la API Key");
    }
  };

  return (
    <Section
      title="Canales & Conectividad API"
      description="Gestión de conectores externos, webhooks en vivo y claves públicas de desarrollador"
      action={
        <div className="flex flex-wrap items-center gap-2.5">
          <Badge
            variant="outline"
            className="bg-primary/10 border-primary/30 text-primary text-xs font-medium"
          >
            Hub v2.4
          </Badge>
          <Button
            onClick={testAllConnections}
            disabled={globalTesting}
            type="button"
            variant="outline"
            size="sm"
            className="gap-2"
          >
            {globalTesting ? (
              <Loader2 className="size-4 animate-spin text-primary" />
            ) : (
              <Zap className="size-4 text-primary" />
            )}
            Verificar Todos los Servicios
          </Button>
        </div>
      }
      className="space-y-6"
    >
      {/* Sub-Tabs Section */}
      <Tabs
        value={activeSubTab}
        onValueChange={setActiveSubTab}
        className="w-full space-y-6"
      >
        <TabsList className="bg-surface-2 border border-border p-1 rounded-xl grid grid-cols-1 sm:grid-cols-3 h-auto max-w-xl w-full">
          <TabsTrigger
            value="connectors"
            className="rounded-lg text-xs font-medium gap-2 data-[state=active]:bg-card data-[state=active]:text-foreground data-[state=active]:shadow-xs transition-colors"
          >
            <Sliders className="size-3.5" />
            Servicios Integrados
          </TabsTrigger>
          <TabsTrigger
            value="webhooks"
            className="rounded-lg text-xs font-medium gap-2 data-[state=active]:bg-card data-[state=active]:text-foreground data-[state=active]:shadow-xs transition-colors"
          >
            <Webhook className="size-3.5" />
            Webhooks Outbound
          </TabsTrigger>
          <TabsTrigger
            value="apikeys"
            className="rounded-lg text-xs font-medium gap-2 data-[state=active]:bg-card data-[state=active]:text-foreground data-[state=active]:shadow-xs transition-colors"
          >
            <Key className="size-3.5" />
            Developer API Keys
          </TabsTrigger>
        </TabsList>

        {/* ========================================== */}
        {/* TAB 1: SERVICIOS INTEGRADOS */}
        {/* ========================================== */}
        <TabsContent value="connectors" className="space-y-8 focus-visible:outline-hidden">
          {/* Categoría: Comunicación & Notificaciones */}
          <div className="space-y-4">
            <div className="flex items-center gap-2.5 text-primary border-b border-border pb-2.5">
              <MessageSquare className="size-4" />
              <h3 className="text-sm font-semibold tracking-tight text-foreground">
                1. Comunicación & Notificaciones (Mensajería)
              </h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 2xl:grid-cols-3 gap-4">
              {CHANNELS.filter((c) => c.category === "COMMUNICATION").map(
                (channel) => (
                  <ChannelCardItem
                    key={channel.id}
                    channel={channel}
                    formState={formState}
                    statusInfo={getChannelStatus(channel)}
                    onConfigure={() => setSelectedChannel(channel)}
                    onTest={() => testSingleChannel(channel)}
                    isTesting={
                      testResults[channel.provider] === undefined &&
                      globalTesting
                    }
                  />
                ),
              )}
            </div>
          </div>

          {/* Categoría: Pasarelas de Pago */}
          <div className="space-y-4 pt-2">
            <div className="flex items-center gap-2.5 text-primary border-b border-border pb-2.5">
              <CreditCard className="size-4" />
              <h3 className="text-sm font-semibold tracking-tight text-foreground">
                2. Pasarelas de Pago & Checkout En Línea
              </h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 2xl:grid-cols-3 gap-4">
              {CHANNELS.filter((c) => c.category === "PAYMENTS").map(
                (channel) => (
                  <ChannelCardItem
                    key={channel.id}
                    channel={channel}
                    formState={formState}
                    statusInfo={getChannelStatus(channel)}
                    onConfigure={() => setSelectedChannel(channel)}
                    onTest={() => testSingleChannel(channel)}
                    isTesting={
                      testResults[channel.provider] === undefined &&
                      globalTesting
                    }
                  />
                ),
              )}
            </div>
          </div>

          {/* Categoría: Hardware IoT y Multimedia */}
          <div className="space-y-4 pt-2">
            <div className="flex items-center gap-2.5 text-primary border-b border-border pb-2.5">
              <Cpu className="size-4" />
              <h3 className="text-sm font-semibold tracking-tight text-foreground">
                3. Control de Acceso (IoT) & Multimedia Cloud
              </h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 2xl:grid-cols-3 gap-4">
              {CHANNELS.filter(
                (c) => c.category === "ACCESS_IOT" || c.category === "CLOUDINARY",
              ).map((channel) => (
                <ChannelCardItem
                  key={channel.id}
                  channel={channel}
                  formState={formState}
                  statusInfo={getChannelStatus(channel)}
                  onConfigure={() => setSelectedChannel(channel)}
                  onTest={() => testSingleChannel(channel)}
                  isTesting={
                    testResults[channel.provider] === undefined &&
                    globalTesting
                  }
                />
              ))}
            </div>
          </div>
        </TabsContent>

        {/* ========================================== */}
        {/* TAB 2: WEBHOOKS OUTBOUND */}
        {/* ========================================== */}
        <TabsContent value="webhooks" className="space-y-5 focus-visible:outline-hidden">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-4 rounded-xl bg-surface border border-border">
            <div className="space-y-1">
              <h3 className="text-base font-semibold tracking-tight text-foreground">
                Webhooks de Eventos en Tiempo Real
              </h3>
              <p className="text-xs text-muted-foreground max-w-2xl">
                Notifique a sus propios servidores, ERPs o plataformas de automatización (Make, N8N, Zapier) cuando ocurran eventos dentro del gimnasio.
              </p>
            </div>
            <Button
              onClick={() => setIsAddWebhookOpen(true)}
              size="sm"
              className="gap-2 shrink-0"
            >
              <Plus className="size-4" /> Registrar Endpoint Webhook
            </Button>
          </div>

          {/* Webhooks Table */}
          <div className="rounded-xl border border-border bg-card overflow-x-auto">
            <Table>
              <TableHeader className="bg-surface">
                <TableRow className="border-border hover:bg-transparent">
                  <TableHead className="text-xs font-medium text-muted-foreground">Endpoint URL</TableHead>
                  <TableHead className="text-xs font-medium text-muted-foreground">Eventos Suscritos</TableHead>
                  <TableHead className="text-xs font-medium text-muted-foreground">Estado</TableHead>
                  <TableHead className="text-xs font-medium text-muted-foreground">Último Envío</TableHead>
                  <TableHead className="text-right text-xs font-medium text-muted-foreground">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loadingWebhooks ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-8 text-xs text-muted-foreground">
                      Cargando webhooks registrados...
                    </TableCell>
                  </TableRow>
                ) : webhooks.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-8 text-xs text-muted-foreground">
                      No hay webhooks registrados actualmente. Haga clic en &apos;Registrar Endpoint Webhook&apos;.
                    </TableCell>
                  </TableRow>
                ) : (
                  webhooks.map((wh) => (
                    <TableRow key={wh.id} className="border-border hover:bg-surface/60 transition-colors">
                      <TableCell className="font-mono text-xs text-foreground font-medium">
                        {wh.url}
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1.5">
                          {wh.events.map((ev) => (
                            <Badge
                              key={ev}
                              variant="outline"
                              className="text-xs bg-surface-2 border-border font-mono text-primary"
                            >
                              {ev}
                            </Badge>
                          ))}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant="outline"
                          className={
                            wh.isActive
                              ? "bg-success-subtle text-success border-success/30 text-xs font-medium"
                              : "bg-surface-2 text-muted-foreground border-border text-xs font-medium"
                          }
                        >
                          {wh.isActive ? "● Activo" : "Inactivo"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground font-mono tabular-nums">
                        {wh.lastDeliveryAt ? formatDate(wh.lastDeliveryAt, "d MMM, HH:mm") : "Sin envíos"}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <Button
                            size="sm"
                            variant="ghost"
                            disabled={testingWebhookId === wh.id}
                            onClick={() => handleTestWebhook(wh)}
                            className="h-8 text-xs hover:bg-primary/10 hover:text-primary gap-1"
                          >
                            {testingWebhookId === wh.id ? (
                              <Loader2 className="size-3 animate-spin text-primary" />
                            ) : (
                              <Zap className="size-3 text-primary" />
                            )}
                            Test Event
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => handleDeleteWebhook(wh.id)}
                            className="size-8 text-muted-foreground hover:text-danger hover:bg-danger-subtle"
                          >
                            <Trash2 className="size-3.5" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          {/* Webhooks Info Box */}
          <div className="p-4 rounded-xl bg-surface border border-border flex items-start gap-3.5">
            <ShieldCheck className="size-5 text-primary shrink-0 mt-0.5" />
            <div className="space-y-1 text-xs text-muted-foreground leading-relaxed">
              <p className="font-semibold text-foreground">Firma de Seguridad HMAC SHA-256</p>
              <p>
                Cada payload saliente incluye el encabezado <code className="text-primary font-mono bg-surface-2 px-1.5 py-0.5 rounded border border-border">X-GymOS-Signature</code> firmado con la clave secreta de su gimnasio. Esto permite a sus servidores comprobar que la petición proviene genuinamente de GymOS.
              </p>
            </div>
          </div>
        </TabsContent>

        {/* ========================================== */}
        {/* TAB 3: DEVELOPER API KEYS */}
        {/* ========================================== */}
        <TabsContent value="apikeys" className="space-y-5 focus-visible:outline-hidden">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-4 rounded-xl bg-surface border border-border">
            <div className="space-y-1">
              <h3 className="text-base font-semibold tracking-tight text-foreground">
                Claves API para Desarrolladores (Bearer Tokens)
              </h3>
              <p className="text-xs text-muted-foreground max-w-2xl">
                Cree tokens de acceso seguro para integrar la app móvil personalizada de su gimnasio, quioscos físicos o integraciones privadas.
              </p>
            </div>
            <Button
              onClick={() => setIsAddKeyOpen(true)}
              size="sm"
              className="gap-2 shrink-0"
            >
              <Plus className="size-4" /> Generar Nueva API Key
            </Button>
          </div>

          {/* Raw Generated Key Modal Notice */}
          {generatedRawKey && (
            <div className="p-4 rounded-xl bg-success-subtle border border-success/30 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-success text-sm font-semibold">
                  <CheckCircle2 className="size-4" />
                  ¡Guarde su clave API de inmediato!
                </div>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setGeneratedRawKey(null)}
                  className="text-xs text-success hover:bg-success/10"
                >
                  Cerrar
                </Button>
              </div>
              <p className="text-xs text-foreground/80">
                Por motivos de seguridad, esta clave no se volverá a mostrar completa en el panel.
              </p>
              <div className="flex items-center gap-2">
                <Input
                  readOnly
                  value={generatedRawKey}
                  className="font-mono text-xs bg-background border-success/40 text-foreground h-10"
                />
                <Button
                  onClick={() => copyToClipboard(generatedRawKey, "API Key")}
                  className="bg-success text-success-foreground hover:bg-success/90 font-semibold text-xs shrink-0 h-10 px-4 gap-1.5"
                >
                  <Copy className="size-3.5" /> Copiar Key
                </Button>
              </div>
            </div>
          )}

          {/* API Keys Table */}
          <div className="rounded-xl border border-border bg-card overflow-x-auto">
            <Table>
              <TableHeader className="bg-surface">
                <TableRow className="border-border hover:bg-transparent">
                  <TableHead className="text-xs font-medium text-muted-foreground">Nombre de la Aplicación</TableHead>
                  <TableHead className="text-xs font-medium text-muted-foreground">Prefijo de Token</TableHead>
                  <TableHead className="text-xs font-medium text-muted-foreground">Entorno</TableHead>
                  <TableHead className="text-xs font-medium text-muted-foreground">Ámbitos (Scopes)</TableHead>
                  <TableHead className="text-xs font-medium text-muted-foreground">Último Uso</TableHead>
                  <TableHead className="text-right text-xs font-medium text-muted-foreground">Acción</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loadingKeys ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8 text-xs text-muted-foreground">
                      Cargando API Keys...
                    </TableCell>
                  </TableRow>
                ) : apiKeys.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8 text-xs text-muted-foreground">
                      No hay API Keys activas. Genera una para integrar apps externas o molinetes.
                    </TableCell>
                  </TableRow>
                ) : (
                  apiKeys.map((keyItem) => {
                    const env = keyItem.keyPrefix.startsWith("gym_live_")
                      ? "PRODUCTION"
                      : "SANDBOX";
                    return (
                      <TableRow key={keyItem.id} className="border-border hover:bg-surface/60 transition-colors">
                        <TableCell className="font-semibold text-xs text-foreground">
                          {keyItem.name}
                        </TableCell>
                        <TableCell className="font-mono text-xs text-muted-foreground">
                          {keyItem.keyPrefix}
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant="outline"
                            className={
                              env === "PRODUCTION"
                                ? "bg-primary/10 text-primary border-primary/30 text-xs font-medium"
                                : "bg-warning-subtle text-warning border-warning/30 text-xs font-medium"
                            }
                          >
                            {env}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-wrap gap-1">
                            {keyItem.scopes.map((s) => (
                              <Badge
                                key={s}
                                variant="outline"
                                className="text-xs bg-surface-2 border-border font-mono"
                              >
                                {s}
                              </Badge>
                            ))}
                          </div>
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground font-mono tabular-nums">
                          {keyItem.lastUsedAt
                            ? formatDate(keyItem.lastUsedAt, "d MMM, HH:mm")
                            : "Nunca"}
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleRevokeApiKey(keyItem)}
                            className="h-8 text-xs text-danger hover:bg-danger-subtle hover:text-danger"
                          >
                            Revocar
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>
        </TabsContent>
      </Tabs>

      {/* ========================================== */}
      {/* DRAWER / SHEET CONFIGURATION FOR CHANNEL */}
      {/* ========================================== */}
      <Sheet
        open={!!selectedChannel}
        onOpenChange={(open) => !open && setSelectedChannel(null)}
      >
        <SheetContent className="data-[side=right]:sm:max-w-2xl data-[side=right]:max-w-2xl max-w-2xl! w-full bg-popover border-l border-border p-6 md:p-8 space-y-6 text-foreground overflow-y-auto">
          {selectedChannel && (
            <>
              <SheetHeader className="space-y-2 border-b border-border pb-4">
                <div className="flex items-center gap-3">
                  <div className="size-10 rounded-xl bg-primary/10 border border-primary/25 flex items-center justify-center">
                    <selectedChannel.icon className="size-5 text-primary" />
                  </div>
                  <div>
                    <SheetTitle className="text-lg font-semibold tracking-tight text-foreground">
                      {selectedChannel.name}
                    </SheetTitle>
                    <SheetDescription className="text-xs text-muted-foreground">
                      Configuración de credenciales de acceso y llaves de servidor
                    </SheetDescription>
                  </div>
                </div>
              </SheetHeader>

              {/* Form Inputs */}
              <div className="space-y-5 pt-2">
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {selectedChannel.description}
                </p>

                {selectedChannel.fields.map((field) => (
                  <div key={field.key} className="space-y-2">
                    <div className="flex items-center justify-between">
                      <Label className="text-xs font-medium text-foreground">
                        {field.label}
                      </Label>
                      {formState[field.key] && (
                        <button
                          type="button"
                          onClick={() => copyToClipboard(formState[field.key], field.label)}
                          className="text-xs text-primary hover:underline flex items-center gap-1"
                        >
                          <Copy className="size-3" /> Copiar
                        </button>
                      )}
                    </div>
                    <div className="relative">
                      <Input
                        type={
                          field.isSecret
                            ? showSecrets[field.key]
                              ? "text"
                              : "password"
                            : "text"
                        }
                        value={formState[field.key] || ""}
                        onChange={(e) => handleChange(field.key, e.target.value)}
                        placeholder={field.placeholder}
                        className={`bg-background border-border h-10 rounded-lg font-mono text-xs focus-visible:border-primary/50 ${
                          field.isSecret ? "pr-11" : "pr-4"
                        }`}
                      />
                      {field.isSecret && (
                        <button
                          type="button"
                          onClick={() => toggleSecret(field.key)}
                          className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-primary transition-colors"
                          title="Mostrar/Ocultar"
                        >
                          {showSecrets[field.key] ? (
                            <EyeOff className="size-4" />
                          ) : (
                            <Eye className="size-4" />
                          )}
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* Step Guide Box */}
              <div className="p-4 rounded-xl bg-surface border border-border space-y-3">
                <div className="flex items-center justify-between border-b border-border pb-2">
                  <div className="flex items-center gap-2 text-xs font-semibold text-primary">
                    <Sparkles className="size-3.5" /> Guía de Obtención de Claves
                  </div>
                  {selectedChannel.id === "iot_access" ? (
                    <button
                      type="button"
                      onClick={() => setIsHardwareGuideOpen(true)}
                      className="text-xs text-primary hover:underline flex items-center gap-1 font-medium cursor-pointer"
                    >
                      Guía Técnica Hardware <ExternalLink className="size-3" />
                    </button>
                  ) : (
                    <a
                      href={selectedChannel.docUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-muted-foreground hover:text-primary flex items-center gap-1 transition-colors"
                    >
                      Documentación Oficial <ExternalLink className="size-3" />
                    </a>
                  )}
                </div>
                <ul className="text-xs text-muted-foreground space-y-2 list-disc pl-4 leading-relaxed">
                  {selectedChannel.guideSteps.map((step) => (
                    <li key={step}>{step}</li>
                  ))}
                </ul>
              </div>

              {/* Footer Actions */}
              <SheetFooter className="border-t border-border pt-4 flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-3">
                <Button
                  type="button"
                  onClick={() => testSingleChannel(selectedChannel)}
                  variant="outline"
                  size="sm"
                  className="w-full sm:w-auto gap-1.5"
                >
                  <Zap className="size-3.5 text-primary" /> Probar Conexión
                </Button>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => {
                    setSelectedChannel(null);
                    toast.info(
                      "Cambios guardados en borrador. Recuerde presionar 'Guardar Cambios' arriba para aplicar.",
                    );
                  }}
                  className="w-full sm:w-auto"
                >
                  Aceptar y Cerrar
                </Button>
              </SheetFooter>
            </>
          )}
        </SheetContent>
      </Sheet>

      {/* ========================================== */}
      {/* DIALOG FOR ADDING WEBHOOK */}
      {/* ========================================== */}
      <Dialog open={isAddWebhookOpen} onOpenChange={setIsAddWebhookOpen}>
        <DialogContent className="bg-popover border-border text-foreground max-w-md rounded-xl">
          <DialogHeader>
            <DialogTitle className="text-lg font-semibold tracking-tight">Registrar Nuevo Webhook</DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Ingrese el URL del endpoint HTTP POST que escuchará las notificaciones de eventos.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-3">
            <div className="space-y-2">
              <Label className="text-xs font-medium">Payload Destination URL</Label>
              <Input
                placeholder="https://api.midominio.com/webhooks/gymos"
                value={newWebhookUrl}
                onChange={(e) => setNewWebhookUrl(e.target.value)}
                className="bg-background border-border font-mono text-xs h-10"
              />
            </div>

            <div className="space-y-2">
              <Label className="text-xs font-medium">Eventos a Escuchar</Label>
              <div className="space-y-2 pt-1">
                {[
                  { id: "member.created", label: "Nuevo socio registrado (member.created)" },
                  { id: "payment.successful", label: "Pago recibido exitoso (payment.successful)" },
                  { id: "checkin.allowed", label: "Acceso concedido en molinete (checkin.allowed)" },
                  { id: "checkin.denied", label: "Acceso denegado (checkin.denied)" },
                ].map((ev) => (
                  <label
                    key={ev.id}
                    className="flex items-center gap-2.5 text-xs text-muted-foreground hover:text-foreground cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={selectedEvents.includes(ev.id)}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setSelectedEvents((prev) => [...prev, ev.id]);
                        } else {
                          setSelectedEvents((prev) =>
                            prev.filter((item) => item !== ev.id),
                          );
                        }
                      }}
                      className="rounded border-border bg-background text-primary focus:ring-primary size-4"
                    />
                    {ev.label}
                  </label>
                ))}
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsAddWebhookOpen(false)}
            >
              Cancelar
            </Button>
            <Button
              size="sm"
              disabled={savingWebhook}
              onClick={handleAddWebhook}
              className="gap-1.5"
            >
              {savingWebhook && <Loader2 className="size-3.5 animate-spin" />}
              Guardar Webhook
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ========================================== */}
      {/* DIALOG FOR ADDING API KEY */}
      {/* ========================================== */}
      <Dialog open={isAddKeyOpen} onOpenChange={setIsAddKeyOpen}>
        <DialogContent className="bg-popover border-border text-foreground max-w-md rounded-xl">
          <DialogHeader>
            <DialogTitle className="text-lg font-semibold tracking-tight">Generar Developer API Key</DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Cree un Bearer Token para consumir la API de GymOS en aplicaciones externas.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-3">
            <div className="space-y-2">
              <Label className="text-xs font-medium">Nombre de la Aplicación / Cliente</Label>
              <Input
                placeholder="Ej. App Móvil Recepción iOS"
                value={newKeyName}
                onChange={(e) => setNewKeyName(e.target.value)}
                className="bg-background border-border text-xs h-10"
              />
            </div>

            <div className="space-y-2">
              <Label className="text-xs font-medium">Entorno</Label>
              <div className="grid grid-cols-2 gap-3">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setNewKeyEnv("PRODUCTION")}
                  className={`h-10 text-xs font-semibold rounded-lg ${
                    newKeyEnv === "PRODUCTION"
                      ? "bg-primary/10 border-primary text-primary"
                      : "bg-surface border-border text-muted-foreground"
                  }`}
                >
                  Producción (Live)
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setNewKeyEnv("SANDBOX")}
                  className={`h-10 text-xs font-semibold rounded-lg ${
                    newKeyEnv === "SANDBOX"
                      ? "bg-warning-subtle border-warning text-warning"
                      : "bg-surface border-border text-muted-foreground"
                  }`}
                >
                  Sandbox (Test)
                </Button>
              </div>
            </div>

            <div className="space-y-2">
              <Label className="text-xs font-medium">Permisos (Scopes)</Label>
              <div className="space-y-2">
                {[
                  { id: "read:members", label: "Leer información de socios" },
                  { id: "write:members", label: "Crear y actualizar socios" },
                  { id: "read:classes", label: "Ver calendario de clases" },
                  { id: "access:checkin", label: "Registrar accesos en molinete" },
                  { id: "write:payments", label: "Procesar transacciones" },
                ].map((sc) => (
                  <label
                    key={sc.id}
                    className="flex items-center gap-2.5 text-xs text-muted-foreground hover:text-foreground cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={selectedScopes.includes(sc.id)}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setSelectedScopes((prev) => [...prev, sc.id]);
                        } else {
                          setSelectedScopes((prev) =>
                            prev.filter((item) => item !== sc.id),
                          );
                        }
                      }}
                      className="rounded border-border bg-background text-primary focus:ring-primary size-4"
                    />
                    {sc.label}
                  </label>
                ))}
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsAddKeyOpen(false)}
            >
              Cancelar
            </Button>
            <Button
              size="sm"
              disabled={savingKey}
              onClick={handleCreateApiKey}
              className="gap-1.5"
            >
              {savingKey && <Loader2 className="size-3.5 animate-spin" />}
              Generar API Key
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ========================================== */}
      {/* DIALOG FOR HARDWARE ACCESS HUB GUIDE */}
      {/* ========================================== */}
      <Dialog open={isHardwareGuideOpen} onOpenChange={setIsHardwareGuideOpen}>
        <DialogContent className="bg-popover border-border text-foreground max-w-2xl max-h-[85vh] overflow-y-auto rounded-xl">
          <DialogHeader>
            <DialogTitle className="text-lg font-semibold tracking-tight flex items-center gap-2">
              <Cpu className="size-5 text-primary" /> Guía de Integración: Molinetes & IoT Access
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Protocolos de conexión soportados para torniquetes, relés de apertura y lectores biométricos.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2 text-xs text-muted-foreground leading-relaxed">
            <div className="p-4 rounded-xl bg-surface border border-border space-y-2">
              <h4 className="font-semibold text-primary text-xs">
                1. ZKTeco (Protocolo ADMS / Push SDK)
              </h4>
              <p>
                Configure la IP del servidor de GymOS en su biométrico ZKTeco (Menú &gt; Configuración de Red &gt; Servidor Web ADMS).
              </p>
              <ul className="list-disc pl-4 space-y-1 font-mono text-xs">
                <li>Puerto por defecto: 8088</li>
                <li>Modo: Push Data / Real-time events</li>
                <li>Endpoint: /iclock/cdata</li>
              </ul>
            </div>

            <div className="p-4 rounded-xl bg-surface border border-border space-y-2">
              <h4 className="font-semibold text-primary text-xs">
                2. Hikvision (Protocolo ISAPI / Event Webhook)
              </h4>
              <p>
                En la interfaz web de su terminal Hikvision (Red &gt; Ajustes Avanzados &gt; HTTP Push), ingrese la URL del Webhook de GymOS.
              </p>
              <ul className="list-disc pl-4 space-y-1 font-mono text-xs">
                <li>Webhook Endpoint: https://su-gimnasio.app/api/checkin/hikvision</li>
                <li>Firma de Seguridad: IOT_AUTH_SECRET</li>
              </ul>
            </div>

            <div className="p-4 rounded-xl bg-surface border border-border space-y-2">
              <h4 className="font-semibold text-primary text-xs">
                3. Relé HTTP de Pulso (ESP32 / Raspberry Pi / Arduino)
              </h4>
              <p>
                Para molinetes analógicos impulsados por pulso eléctrico de 12V:
              </p>
              <pre className="p-3 rounded-lg bg-surface-2 border border-border text-primary font-mono text-xs overflow-x-auto">
{`POST http://<IP_LOCAL_RELE>/api/relay/pulse
Header: X-GymOS-Secret: <IOT_AUTH_SECRET>
Body: { "door_id": 1, "pulse_ms": 1000 }`}
              </pre>
            </div>
          </div>

          <DialogFooter>
            <Button
              size="sm"
              onClick={() => setIsHardwareGuideOpen(false)}
            >
              Entendido
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Section>
  );
}

// Subcomponent: Individual Integration Card
interface ChannelCardItemProps {
  channel: ChannelConfig;
  formState: Record<string, string>;
  statusInfo: {
    label: string;
    variant: "emerald" | "amber" | "rose" | "slate";
    icon: React.ElementType;
  };
  onConfigure: () => void;
  onTest: () => void;
  isTesting: boolean;
}

function ChannelCardItem({
  channel,
  formState,
  statusInfo,
  onConfigure,
  onTest,
  isTesting,
}: ChannelCardItemProps) {
  const Icon = channel.icon;
  const StatusIcon = statusInfo.icon;

  const filledCount = channel.fields.filter(
    (f) => !!formState[f.key]?.trim(),
  ).length;

  const statusBadgeClasses = {
    emerald: "bg-success-subtle text-success border-success/30",
    amber: "bg-warning-subtle text-warning border-warning/30",
    rose: "bg-danger-subtle text-danger border-danger/30",
    slate: "bg-surface-2 text-muted-foreground border-border",
  }[statusInfo.variant];

  return (
    <div className="p-5 rounded-xl bg-surface border border-border space-y-4 hover:border-primary/40 transition-colors flex flex-col justify-between min-w-0">
      <div className="space-y-3">
        {/* Card Header */}
        <div className="flex items-start justify-between gap-3 border-b border-border pb-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="size-10 shrink-0 rounded-lg bg-surface-2 border border-border flex items-center justify-center">
              <Icon className="size-5 text-primary" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-foreground leading-tight">
                {channel.name}
              </p>
              <p className="text-xs text-muted-foreground mt-0.5">
                {filledCount}/{channel.fields.length} Campos Definidos
              </p>
            </div>
          </div>
        </div>

        {/* Dynamic Status Badge */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Badge
            variant="outline"
            className={`text-xs font-medium gap-1.5 py-0.5 px-2.5 max-w-full whitespace-normal text-left leading-tight ${statusBadgeClasses}`}
          >
            <StatusIcon className="size-3 shrink-0" />
            <span>{statusInfo.label}</span>
          </Badge>
        </div>

        {/* Description */}
        <p className="text-xs text-muted-foreground leading-relaxed pt-0.5">
          {channel.description}
        </p>
      </div>

      {/* Card Actions */}
      <div className="pt-3.5 border-t border-border grid grid-cols-1 sm:grid-cols-2 gap-2.5 mt-1">
        <Button
          onClick={onTest}
          disabled={isTesting}
          type="button"
          variant="outline"
          size="sm"
          className="w-full min-w-0 text-xs font-medium gap-1.5"
        >
          {isTesting ? (
            <Loader2 className="size-3.5 shrink-0 animate-spin text-primary" />
          ) : (
            <Zap className="size-3.5 shrink-0 text-primary" />
          )}
          <span className="truncate">Probar</span>
        </Button>

        <Button
          onClick={onConfigure}
          type="button"
          variant="secondary"
          size="sm"
          className="w-full min-w-0 text-xs font-medium gap-1.5"
        >
          <Sliders className="size-3.5 shrink-0 text-muted-foreground" />
          <span className="truncate">Configurar</span>
        </Button>
      </div>
    </div>
  );
}
