import { createFileRoute, Link, notFound, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import {
  ChevronLeft,
  CalendarDays,
  Users,
  ShieldCheck,
  CreditCard,
  Wallet,
  Building2,
  CheckCircle2,
  MapPin,
  Download,
  Tag,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";

import { destinasiList, formatRupiah, type Destinasi } from "@/lib/destinasi";

export const Route = createFileRoute("/pembayaran/$slug")({
  loader: ({ params }) => {
    const destinasi = destinasiList.find((d) => d.slug === params.slug);
    if (!destinasi) throw notFound();
    return { destinasi };
  },
  component: PembayaranPage,
});

type Metode = "transfer" | "ewallet" | "kartu";

const BIAYA_LAYANAN = 25000;
const DISKON_MIN_ORANG = 4;
const DISKON_PERSEN = 10;

const metodePembayaran: { id: Metode; label: string; deskripsi: string; icon: any }[] = [
  { id: "transfer", label: "Transfer Bank", deskripsi: "BCA, Mandiri, BNI", icon: Building2 },
  { id: "ewallet", label: "E-Wallet", deskripsi: "GoPay, OVO, DANA", icon: Wallet },
  { id: "kartu", label: "Kartu Kredit", deskripsi: "Visa / Mastercard", icon: CreditCard },
];

function hitungRincian(destinasi: Destinasi, jumlah: number) {
  const subtotal = destinasi.harga * jumlah;
  const diskon = jumlah >= DISKON_MIN_ORANG ? Math.round(subtotal * DISKON_PERSEN / 100) : 0;
  const total = subtotal - diskon + BIAYA_LAYANAN;

  return { subtotal, diskon, total };
}

interface DataStruk {
  kodePesanan: string;
  nama: string;
  email: string;
  telepon: string;
  alamat: string;
  tanggal: string;
  jumlah: number;
  metode: string;
  destinasi: Destinasi;
  subtotal: number;
  diskon: number;
  total: number;
}

function PembayaranPage() {
  const { destinasi } = Route.useLoaderData();
  const navigate = useNavigate();

  const [nama, setNama] = useState("");
  const [email, setEmail] = useState("");
  const [telepon, setTelepon] = useState("");
  const [alamat, setAlamat] = useState("");
  const [tanggal, setTanggal] = useState("");
  const [jumlah, setJumlah] = useState(1);
  const [metode, setMetode] = useState<Metode>("transfer");
  const [submitting, setSubmitting] = useState(false);
  const [sukses, setSukses] = useState(false);
  const [struk, setStruk] = useState<DataStruk | null>(null);
  const [showError, setShowError] = useState(false);

  const { subtotal, diskon, total } = hitungRincian(destinasi, jumlah);

  const errors = {
    nama: nama.trim().length > 1 ? "" : "Nama wajib diisi",
    email: /^\S+@\S+\.\S+$/.test(email) ? "" : "Email tidak valid",
    telepon: telepon.length >= 8 ? "" : "No telepon minimal 8 digit",
    alamat: alamat.length > 4 ? "" : "Alamat wajib diisi",
    tanggal: tanggal ? "" : "Tanggal wajib diisi",
    jumlah: jumlah >= 1 ? "" : "Minimal 1 orang",
  };

  const formValid = Object.values(errors).every((e) => e === "");

  function kirimKeSheet(data: any) {
    fetch("https://script.google.com/macros/s/YOUR_URL/exec", {
      method: "POST",
      mode: "no-cors",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
  }

  async function unduhStruk(data: DataStruk) {
    const { jsPDF } = await import("jspdf");
    const doc = new jsPDF();

    doc.setFontSize(16);
    doc.text("Struk Pembayaran", 20, 20);
    doc.setFontSize(12);

    doc.text(`Kode: ${data.kodePesanan}`, 20, 40);
    doc.text(`Nama: ${data.nama}`, 20, 50);
    doc.text(`Total: ${formatRupiah(data.total)}`, 20, 60);

    doc.save(`Struk-${data.kodePesanan}.pdf`);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    if (!formValid) {
      setShowError(true);
      return;
    }

    setSubmitting(true);

    const kodePesanan = `DI-${Date.now().toString().slice(-6)}`;

    const dataFinal: DataStruk = {
      kodePesanan,
      nama,
      email,
      telepon,
      alamat,
      tanggal,
      jumlah,
      metode,
      destinasi,
      subtotal,
      diskon,
      total,
    };

    setTimeout(() => {
      setSubmitting(false);
      setStruk(dataFinal);
      setSukses(true);
      kirimKeSheet(dataFinal);
    }, 1000);
  }

  if (sukses && struk) {
    return (
      <div className="p-6 text-center">
        <CheckCircle2 className="mx-auto h-12 w-12 text-green-500" />
        <h1 className="text-2xl font-bold mt-4">Pembayaran Berhasil</h1>

        <Button className="mt-6" onClick={() => unduhStruk(struk)}>
          <Download className="w-4 h-4 mr-2" />
          Unduh Struk
        </Button>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-3xl mx-auto">
      <h1 className="text-2xl font-bold mb-4">Pembayaran</h1>

      <form onSubmit={handleSubmit} className="space-y-4">

        <Input placeholder="Nama" value={nama} onChange={(e) => setNama(e.target.value)} />
        <Input placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
        <Input placeholder="Telepon" value={telepon} onChange={(e) => setTelepon(e.target.value)} />
        <Input placeholder="Alamat" value={alamat} onChange={(e) => setAlamat(e.target.value)} />
        <Input type="date" value={tanggal} onChange={(e) => setTanggal(e.target.value)} />

        <Input
          type="number"
          min={1}
          value={jumlah}
          onChange={(e) => setJumlah(Number(e.target.value))}
        />

        <Button type="submit" disabled={submitting}>
          {submitting ? "Memproses..." : "Bayar"}
        </Button>

        {showError && !formValid && (
          <p className="text-red-500 text-sm">Lengkapi semua data</p>
        )}
      </form>
    </div>
  );
}
