export class CardEntity {
  id: string;
  columnId: string;
  boardId: string;
  title: string;
  description: string | null;
  position: number;
  dueAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}
