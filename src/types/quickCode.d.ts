type QuickCodeItem = {
  id: number;
  pid: number | null;
  label: string;
  value: string;
  path: string;
  icon?: string;
  desc?: string;
};
type QuickCodeTreeItem = QuickCodeItem & {
  children?: QuickCodeItem[];
};
