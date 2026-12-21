"use client";

import { toast } from "sonner";
import { useMemo, useState } from "react";
import {
  Card,
  Table,
  Button,
  Modal,
  Form,
  Input,
  Space,
} from "antd";
import {
  EditOutlined,
  PlusOutlined,
  HolderOutlined,
  DeleteOutlined,
} from "@ant-design/icons";
import { motion, AnimatePresence } from "framer-motion";
import { slugInsert } from "@/hooks/slugInsert";
import type { Category } from "@/types/CategoryType";
import type { SupabaseClient } from "@supabase/supabase-js";
import { CategoryFormValues } from "@/types/CategoryFormValuesType";
import CatalogSearch, { matchesCatalogSearch } from "./CatalogSearch";
import CatalogOrderModal from "./CatalogOrderModal";
import { CatalogImageField, CatalogImageThumb, useCatalogImage } from "./CatalogImageField";
import { sortByCatalogOrder } from "@/lib/catalog/order";

export default function CategorySection({
  categories,
  fetchAll,
  supabase,
  loading,
}: {
  categories: Category[];
  fetchAll: () => void;
  supabase: SupabaseClient;
  loading: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [openDelete, setOpenDelete] = useState(false);
  const [deleting, setDeleting] = useState<Category | null>(null);
  const [editing, setEditing] = useState<Category | null>(null);
  const [search, setSearch] = useState("");
  const [orderOpen, setOrderOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deletingBusy, setDeletingBusy] = useState(false);
  const image = useCatalogImage(supabase, "categories");
  const [form] = Form.useForm();

  const filteredCategories = useMemo(
    () => categories.filter((category) =>
      matchesCatalogSearch(search, [category.name_fr, category.name_nl, category.name_en, category.slug])
    ),
    [categories, search]
  );

  // --- Ajout ---
  async function add(values: CategoryFormValues) {
    const imageUrl = await image.resolveUrl(null);
    const ok = await slugInsert(supabase, "categories", { ...values, image_url: imageUrl });
    if (ok) {
      form.resetFields();
      image.reset();
      setOpen(false);
      fetchAll();
    }
  }

  // --- Mise à jour ---
  async function update(values: CategoryFormValues) {
    if (!editing) return;
  
    const imageUrl = await image.resolveUrl(editing.image_url ?? null);

    const { error } = await supabase
      .from("categories")
      .update({
        name_fr: values.name_fr,
        name_nl: values.name_nl,
        name_en: values.name_en,
        image_url: imageUrl,
      })
      .eq("id", editing.id);
  
    if (error) {
      toast.error("Catégorie non mise à jour", { description: error.message });
      return;
    }
  
    toast.success("Catégorie mise à jour", { description: values.name_fr });
    setEditing(null);
    image.reset();
    setOpen(false);
    form.resetFields();
    fetchAll();
  }  

  // --- Suppression ---
  async function confirmDelete() {
    if (!deleting) return;
    setDeletingBusy(true);
    const { error } = await supabase
      .from("categories")
      .delete()
      .eq("id", deleting.id);
    setDeletingBusy(false);

    if (error) {
      toast.error("Suppression impossible", { description: error.message.includes("foreign key") ? "Cette catégorie contient encore des éléments (sous-catégories ou produits). Déplacez-les ou supprimez-les d’abord." : error.message });
      return;
    }

    toast.success("Catégorie supprimée", { description: deleting.name_fr });
    setDeleting(null);
    setOpenDelete(false);
    fetchAll();
  }

  

  async function handleSubmit(values: CategoryFormValues) {
    setSaving(true);
    try {
      if (editing) await update(values);
      else await add(values);
    } catch (error: any) {
      toast.error("Enregistrement impossible", { description: error?.message ?? String(error) });
    } finally {
      setSaving(false);
    }
  }

  const orange = "#f97316";

  return (
    <Card
      title={
        <span style={{ fontWeight: 600, fontSize: "18px", color: orange }}>
          Catégories
        </span>
      }
      extra={
        <Space>
        <Button icon={<HolderOutlined />} onClick={() => setOrderOpen(true)}>
          Gérer l’ordre
        </Button>
        <Button
          icon={<PlusOutlined />}
          onClick={() => {
            form.resetFields();
            setEditing(null);
            image.reset();
            setOpen(true);
          }}
          style={{
            background: orange,
            borderColor: orange,
            color: "white",
            fontWeight: 600,
            padding: "0 18px",
            borderRadius: "8px",
          }}
        >
          Ajouter
        </Button>
        </Space>
      }
    >
      <CatalogSearch
        value={search}
        onChange={setSearch}
        placeholder="Rechercher une catégorie par nom ou slug…"
        resultCount={filteredCategories.length}
        totalCount={categories.length}
      />
      <Table
        scroll={{ x: "max-content" }}
        rowKey="id"
        dataSource={filteredCategories}
        loading={loading}
        columns={[
          { title: "Nom", dataIndex: "name_fr" },          
          {
            title: "Image",
            render: (_, record) =>
              <CatalogImageThumb url={record.image_url} />,
          },         
          {
            title: "Actions",
            render: (_, record) => (
              <Space>
                <Button 
                  size="small"
                  icon={<EditOutlined />}
                  style={{
                    background: orange,
                    borderColor: orange,
                    color: "white",
                    borderRadius: "6px",
                  }}
                  onClick={() => {
                    setEditing(record);
                    form.setFieldsValue(record);
                    image.reset(record.image_url);
                    setOpen(true);
                  }}
                />
                <Button 
                  danger
                  size="small"
                  icon={<DeleteOutlined />}
                  onClick={() => {
                    setDeleting(record);
                    setOpenDelete(true);
                  }}
                  style={{
                    borderRadius: "6px",
                  }}
                />
              </Space>
            ),
          },
        ]}
      />

      {/* --- MODALE AJOUT / MODIF --- */}
      <AnimatePresence>
        {open && (
          <Modal
            className="product-modal"
            width="80%"
            open={open}
            onCancel={() => {
              setOpen(false);
              setEditing(null);
              form.resetFields();
            }}
            footer={null}
            destroyOnHidden
            centered
            styles={{
              wrapper: {
                paddingTop: 40,
                paddingBottom: 40,
              },
              header: { borderBottom: "none", paddingTop: 20 },
              content: { borderRadius: "12px", padding: "0 24px 24px" },
            }}
            title={
              <span style={{ fontWeight: 600, fontSize: "18px", color: orange }}>
                {editing ? "Modifier la catégorie" : "Ajouter une catégorie"}
              </span>
            }
          >
            <motion.div
              key="modal-content"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ type: "spring", stiffness: 120, damping: 15 }}
            >
              <Form form={form} layout="vertical" onFinish={handleSubmit}>
                <Form.Item
                  name="name_fr"
                  label="Nom (FR)"
                  rules={[{ required: true }]}
                >
                  <Input />
                </Form.Item>
                <Form.Item
                  name="name_nl"
                  label="Nom (NL)"
                  rules={[{ required: true }]}
                >
                  <Input />
                </Form.Item>
                <Form.Item
                  name="name_en"
                  label="Nom (EN)"
                  rules={[{ required: true }]}
                >
                  <Input />
                </Form.Item>

                <CatalogImageField label="Image de la catégorie" image={image} />

                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 }}
                >
                  <Button type="primary" htmlType="submit" block loading={saving} style={{ backgroundColor: orange, borderColor: orange, height: "48px" }}>
                    {editing ? "Mettre à jour" : "Enregistrer"}
                  </Button>
                </motion.div>
              </Form>
            </motion.div>
          </Modal>
        )}
      </AnimatePresence>

      {/* --- MODALE SUPPRESSION --- */}
      <AnimatePresence>
        {openDelete && deleting && (
          <Modal
            open={openDelete}
            onCancel={() => {
              setOpenDelete(false);
              setDeleting(null);
            }}
            footer={null}
            destroyOnClose
            centered
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ type: "spring", stiffness: 150, damping: 15 }}
            >
              <p>
                Voulez-vous vraiment supprimer la catégorie{" "}
                <b>{deleting.name_fr}</b> ?
              </p>
              <Space style={{ marginTop: 16, display: "flex", justifyContent: "start" }}>
                <Button onClick={() => setOpenDelete(false)}>Annuler</Button>
                <Button danger type="primary" loading={deletingBusy} onClick={confirmDelete}>
                  Supprimer
                </Button>
              </Space>
            </motion.div>
          </Modal>
        )}
      </AnimatePresence>
      <CatalogOrderModal
        open={orderOpen}
        onClose={() => setOrderOpen(false)}
        onSaved={fetchAll}
        supabase={supabase}
        table="categories"
        title="Ordre d’affichage des catégories"
        description="Faites glisser les catégories. L’ordre est appliqué au menu, à la page Catégories et à tout le site."
        groups={[{ key: "all", items: categories }]}
      />
    </Card>
  );
}
