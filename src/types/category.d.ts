type CategoryItem = {
  id: number;
  pid: number | null;
  label: string;
  value: string;
  path: string;
  icon?: string;
  desc?: string;
};
type CategoryTreeItem = CategoryItem & {
  children?: CategoryTreeItem[];
};
