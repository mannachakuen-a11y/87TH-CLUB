import { requireAdmin } from "@/lib/auth";
import { DropForm } from "@/components/admin/DropForm";
import { PageHead } from "@/components/admin/ui";

export default async function NewDrop() {
  await requireAdmin();
  return <><PageHead title="NEW DROP" /><DropForm d={null} /></>;
}
