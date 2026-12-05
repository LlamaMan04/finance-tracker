import type { FormEvent } from "react";
import type { CategoryDto } from "../../api/contracts";

/** Collects editable category metadata in the application dialog. */
export function CategoryEditForm({
  category,
  disabled,
  onCancel,
  onSubmit,
}: {
  category: CategoryDto;
  disabled: boolean;
  onCancel: () => void;
  onSubmit: (input: CategoryDto) => Promise<void>;
}) {
  /** Converts fields to the existing category contract before saving. */
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    void onSubmit({
      ...category,
      name: String(values.get("categoryName") ?? ""),
      categoryKind: String(values.get("categoryKind") ?? "") as CategoryDto["categoryKind"],
      color: String(values.get("categoryColor") ?? "") || null,
      sortOrder: Number(values.get("categorySortOrder") ?? 0),
    }).catch(() => undefined);
  }

  return (
    <form className="compact-form" onSubmit={submit}>
      <p>Update how this category appears in your workspace.</p>
      <label htmlFor="edit-category-name">Name</label>
      <input
        defaultValue={category.name}
        id="edit-category-name"
        maxLength={100}
        name="categoryName"
        required
      />
      <label htmlFor="edit-category-kind">Type</label>
      <select defaultValue={category.categoryKind} id="edit-category-kind" name="categoryKind">
        <option value="expense">Expense</option>
        <option value="income">Income</option>
      </select>
      <label htmlFor="edit-category-color">Color label (optional)</label>
      <input
        defaultValue={category.color ?? ""}
        id="edit-category-color"
        maxLength={50}
        name="categoryColor"
      />
      <label htmlFor="edit-category-sort-order">Sort order</label>
      <input
        defaultValue={category.sortOrder}
        id="edit-category-sort-order"
        name="categorySortOrder"
        required
        type="number"
      />
      <div className="record-actions">
        <button disabled={disabled}>Save category</button>
        <button className="secondary-button" disabled={disabled} onClick={onCancel} type="button">
          Cancel
        </button>
      </div>
    </form>
  );
}
