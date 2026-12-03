import { requireAdmin } from "@/lib/auth";
import { ProductForm } from "@/components/admin/ProductForm";
import { PageHead } from "@/components/admin/ui";

export default async function NewProduct() {
  await requireAdmin();
  return <><PageHead title="NEW PRODUCT" /><ProductForm p={null} /></>;
}
