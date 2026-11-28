import type { FormEvent } from "react";
import type { CategoryDto } from "../../api/contracts";
import { CategoryForm } from "./CategoryForm";
import { CategoryList } from "./CategoryList";

/** Groups category setup and maintenance away from budget and transaction workflows. */
export function CategoriesScreen({
  categories,
  disabled,
  onArchive,
  onEdit,
  onSubmit,
}: {
  categories: CategoryDto[];
  disabled: boolean;
  onArchive: (category: CategoryDto) => void;
  onEdit: (category: CategoryDto) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}) {
  return (
    <section aria-labelledby="categories-heading" className="screen-stack">
      <div className="screen-heading">
        <div>
          <p className="eyebrow">Classification</p>
          <h2 id="categories-heading">Categories</h2>
          <p>Keep income and expense categories organized for budgets and transaction history.</p>
        </div>
      </div>
      <div className="screen-grid">
        <CategoryForm disabled={disabled} onSubmit={onSubmit} />
        <section className="content-card" aria-labelledby="category-list-heading">
          <h3 id="category-list-heading">Your categories</h3>
          <CategoryList
            categories={categories}
            disabled={disabled}
            onArchive={onArchive}
            onEdit={onEdit}
          />
        </section>
      </div>
    </section>
  );
}
