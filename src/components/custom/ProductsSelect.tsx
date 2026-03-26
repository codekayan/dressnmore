import { useState } from "react";
import { Loader2 } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useGetClothesQueryOptions } from "@/api/v2/clothes/clothes.hooks";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";

type ProductOption = {
  id: number;
  code: string;
  name?: string;
};

type Props = {
  value: string;
  onChange: (value: string) => void;
  branchId?: number;
  disabled?: boolean;
  placeholder?: string;
};

export function ProductsSelect({
  value,
  onChange,
  branchId,
  disabled,
  placeholder = "اختر المنتج...",
}: Props) {
  const [search, setSearch] = useState("");

  const { data, isLoading } = useQuery(
    useGetClothesQueryOptions({
      per_page: 50,
      page: 1,
      ...(branchId && { branch_id: branchId }),
      ...(search?.trim() && { search: search.trim() }),
    })
  );

  const products: ProductOption[] =
    data?.data?.map((c) => ({
      id: c.id,
      code: c.code,
      name: c.description ?? c.code,
    })) ?? [];

  return (
    <Select
      value={value}
      onValueChange={onChange}
      disabled={disabled || isLoading}
    >
      <SelectTrigger>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        <div className="p-2">
          <Input
            placeholder="ابحث عن منتج..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.stopPropagation()}
          />
        </div>
        <ScrollArea className="h-[200px]">
          {isLoading ? (
            <div className="flex justify-center p-4">
              <Loader2 className="h-4 w-4 animate-spin" />
            </div>
          ) : (
            products.map((p) => (
              <SelectItem key={p.id} value={String(p.id)}>
                {p.name || p.code} ({p.code})
              </SelectItem>
            ))
          )}
        </ScrollArea>
      </SelectContent>
    </Select>
  );
}
