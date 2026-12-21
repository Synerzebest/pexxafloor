"use client";

import { useState } from "react";
import { Form, Upload } from "antd";
import { PlusOutlined } from "@ant-design/icons";
import type { UploadFile } from "antd/es/upload/interface";
import type { SupabaseClient } from "@supabase/supabase-js";

const BUCKET = "images-categories";

/**
 * Single catalog image (subcategory, sub-subcategory): upload into `images-categories/<folder>/`.
 * - reset(url) when the form opens (existing image or empty)
 * - resolveUrl(current) on submit: new file → uploaded URL, removed → null, untouched → current
 */
export function useCatalogImage(supabase: SupabaseClient, folder: string) {
  const [fileList, setFileList] = useState<UploadFile[]>([]);
  const [removed, setRemoved] = useState(false);

  function reset(url?: string | null) {
    setRemoved(false);
    setFileList(url ? [{ uid: "-1", name: "image", status: "done", url }] : []);
  }

  async function resolveUrl(current: string | null): Promise<string | null> {
    const file = fileList[0]?.originFileObj as File | undefined;
    if (file) {
      const ext = file.name.split(".").pop();
      const fileName = `${folder}/${Date.now()}.${ext}`;
      const { error } = await supabase.storage.from(BUCKET).upload(fileName, file, { upsert: true });
      if (error) throw error;
      return supabase.storage.from(BUCKET).getPublicUrl(fileName).data.publicUrl;
    }
    return removed ? null : current;
  }

  function onChange(next: UploadFile[]) {
    setFileList(next);
    if (next.length === 0) setRemoved(true);
  }

  return { fileList, onChange, reset, resolveUrl };
}

export function CatalogImageField({
  label,
  image,
}: {
  label: string;
  image: ReturnType<typeof useCatalogImage>;
}) {
  return (
    <Form.Item label={label} extra="Format paysage conseillé (ex : 1200 × 675 px).">
      <Upload
        listType="picture-card"
        accept="image/*"
        fileList={image.fileList}
        maxCount={1}
        onChange={({ fileList }) => image.onChange(fileList)}
        customRequest={({ onSuccess }) => setTimeout(() => onSuccess?.("ok"), 0)}
      >
        {image.fileList.length < 1 && (
          <div>
            <PlusOutlined />
            <div style={{ marginTop: 8 }}>Uploader</div>
          </div>
        )}
      </Upload>
    </Form.Item>
  );
}

/** Thumbnail for the admin tables */
export function CatalogImageThumb({ url }: { url?: string | null }) {
  return url ? (
    <img src={url} alt="" style={{ width: 40, height: 40, objectFit: "contain", borderRadius: 6, background: "white" }} />
  ) : (
    <>-</>
  );
}
