import type { FormEvent } from "react";

/** Captures one category request using only UI fields until Rust validates it. */
export function CategoryForm({
  disabled,
  onSubmit,
}: {
  disabled: boolean;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}) {
  return (
    <form className="form-card" onSubmit={onSubmit}>
      <h3>Add category</h3>
      <label htmlFor="category-name">Name</label>
      <input id="category-name" maxLength={100} name="categoryName" required />
      <label htmlFor="category-kind">Type</label>
      <select defaultValue="expense" id="category-kind" name="categoryKind">
        <option value="expense">Expense</option>
        <option value="income">Income</option>
      </select>
      <label htmlFor="category-color">Color label (optional)</label>
      <input id="category-color" maxLength={32} name="categoryColor" />
      <label htmlFor="category-sort">Sort order</label>
      <input defaultValue="0" id="category-sort" inputMode="numeric" name="categorySort" required />
      <button disabled={disabled}>Create category</button>
    </form>
  );
}
