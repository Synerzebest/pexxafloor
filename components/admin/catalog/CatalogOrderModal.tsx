"use client";

import { toast } from "sonner";
import { useEffect, useMemo, useRef, useState } from "react";
import { Button, Modal } from "antd";
import { HolderOutlined } from "@ant-design/icons";
import type { SupabaseClient } from "@supabase/supabase-js";
import { sortByCatalogOrder } from "@/lib/catalog/order";

type OrderItem = {
  id: string;
  name_fr: string;
  order?: number | null;
  image_url?: string | null;
};

export type OrderGroup<T extends OrderItem> = { key: string; title?: string; items: T[] };

/**
 * Drag-and-drop display order for a catalog level (categories, subcategories, sub-subcategories).
 * Items are reordered within their group only; saving writes `order` = position in the group.
 */
export default function CatalogOrderModal<T extends OrderItem>({
  open,
  onClose,
  onSaved,
  supabase,
  table,
  title,
  description,
  groups,
}: {
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
  supabase: SupabaseClient;
  table: "categories" | "subcategories" | "subsubcategories";
  title: string;
  description: string;
  groups: OrderGroup<T>[];
}) {
  const initial = useMemo(
    () => groups.map((group) => ({ ...group, items: sortByCatalogOrder(group.items) })),
    [groups]
  );
  const [ordered, setOrdered] = useState(initial);
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [overId, setOverId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Fresh copy each time the window opens (cancel = forget the moves). Only on opening:
  // `groups` is rebuilt on every parent render and must not wipe the moves in progress
  const initialRef = useRef(initial);
  initialRef.current = initial;
  useEffect(() => {
    if (open) setOrdered(initialRef.current);
  }, [open]);

  function move(targetId: string) {
    if (!draggedId || draggedId === targetId) return;
    setOrdered((current) =>
      current.map((group) => {
        const from = group.items.findIndex((item) => item.id === draggedId);
        const to = group.items.findIndex((item) => item.id === targetId);
        if (from < 0 || to < 0) return group; // only within the same group
        const items = [...group.items];
        const [moved] = items.splice(from, 1);
        items.splice(to, 0, moved);
        return { ...group, items };
      })
    );
  }

  async function save() {
    // Only write rows whose position actually changed
    const changes = ordered.flatMap((group) =>
      group.items
        .map((item, index) => ({ id: item.id, order: index, previous: item.order }))
        .filter((item) => item.previous !== item.order)
    );
    if (!changes.length) {
      toast.info("Aucun changement d’ordre à enregistrer");
      onClose();
      return;
    }

    setSaving(true);
    const results = await Promise.all(
      changes.map((change) => supabase.from(table).update({ order: change.order }).eq("id", change.id))
    );
    setSaving(false);

    const error = results.find((result) => result.error)?.error;
    if (error) {
      toast.error("Ordre non enregistré", { description: error.message });
      return;
    }
    toast.success("Ordre d’affichage enregistré !");
    onClose();
    onSaved();
  }

  return (
    <Modal
      open={open}
      onCancel={onClose}
      title={title}
      width={720}
      centered
      destroyOnHidden
      footer={[
        <Button key="cancel" onClick={onClose}>
          Annuler
        </Button>,
        <Button key="save" type="primary" loading={saving} onClick={save} style={{ background: "#f97316" }}>
          Enregistrer l’ordre
        </Button>,
      ]}
    >
      <p className="mb-5 text-sm text-gray-500">{description}</p>
      <div className="max-h-[65vh] space-y-6 overflow-y-auto pr-2">
        {ordered.map((group) => (
          <section key={group.key}>
            {group.title && (
              <h3 className="sticky top-0 z-10 mb-2 bg-white py-2 text-sm font-semibold text-gray-700">
                {group.title}
              </h3>
            )}
            <div className="space-y-2">
              {group.items.map((item, index) => (
                <div
                  key={item.id}
                  draggable
                  onDragStart={() => setDraggedId(item.id)}
                  onDragEnd={() => {
                    setDraggedId(null);
                    setOverId(null);
                  }}
                  onDragOver={(event) => {
                    event.preventDefault();
                    if (overId !== item.id) setOverId(item.id);
                  }}
                  onDrop={() => {
                    move(item.id);
                    setOverId(null);
                  }}
                  className={`flex cursor-grab items-center gap-3 rounded-xl border bg-white p-3 shadow-sm transition active:cursor-grabbing ${
                    draggedId === item.id
                      ? "border-orange-400 opacity-50"
                      : overId === item.id && draggedId
                      ? "border-orange-400 ring-2 ring-orange-100"
                      : "border-gray-200 hover:border-orange-300"
                  }`}
                >
                  <HolderOutlined className="text-lg text-gray-400" />
                  <span className="grid h-7 w-7 place-items-center rounded-lg bg-orange-50 text-xs font-bold text-orange-700">
                    {index + 1}
                  </span>
                  {item.image_url && (
                    <img src={item.image_url} alt="" className="h-10 w-14 rounded-lg bg-white object-contain" />
                  )}
                  <p className="min-w-0 truncate text-sm font-semibold text-gray-900">{item.name_fr}</p>
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>
    </Modal>
  );
}
