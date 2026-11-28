import type { CategoryDto } from "../../api/contracts";

/** Separates income and expense categories while retaining archives for history context. */
export function CategoryList({
  categories,
  disabled,
  onArchive,
  onEdit,
}: {
  categories: CategoryDto[];
  disabled: boolean;
  onArchive: (category: CategoryDto) => void;
  onEdit: (category: CategoryDto) => void;
}) {
  if (categories.length === 0) return <p>No categories yet.</p>;
  return (
    <div className="category-groups">
      {(["expense", "income"] as const).map((kind) => (
        <section key={kind}>
          <h4>{kind === "expense" ? "Expense categories" : "Income categories"}</h4>
          <ul className="record-list">
            {categories
              .filter((category) => category.categoryKind === kind)
              .map((category) => (
                <li key={category.id}>
                  <span>
                    {category.name}
                    {category.color ? ` · ${category.color}` : ""}
                    {category.isArchived ? " · archived" : ""}
                  </span>
                  {!category.isArchived && (
                    <span className="record-actions">
                      <button
                        className="secondary-button"
                        disabled={disabled}
                        onClick={() => onEdit(category)}
                        type="button"
                      >
                        Edit
                      </button>
                      <button
                        className="danger-button"
                        disabled={disabled}
                        onClick={() => onArchive(category)}
                        type="button"
                      >
                        Archive
                      </button>
                    </span>
                  )}
                </li>
              ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
