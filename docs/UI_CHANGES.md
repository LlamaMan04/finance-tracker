# Needed UI Changes

- [x] Change sidebar hide/show button to be a three-line hamburger icon instead of the current text button. 
- [x] Change sign-out/switch profile/lock options to a profile dropdown menu. Use a circular icon with the first letter of the profile ID/username.
- [x] Add different theme options, including blue-tinted light and dark themes. Allow switching between System, Light, and Dark presets from a dropdown in a settings page linked off of the profile dropdown menu.
- Update each app screen to better fulfull its puspose. 
    - The Overview screen should expose a customizable dashboard of metrics and visualizers. This can be defered until other features exist as well. 
    - The Transactions screen should expose a list of transactions by default, with menu options to add or edit transactions. Prefer icons for buttons instead of words. The Add Transaction dialog should provide a minimal interface, with options only becoming visible after options are selected making them necessary. Optional fields should remain invisible and only expose a "+ add description" link-style button. 
    - The Budgets page should expose a list of current budgets and their current status, with menu options to add budgets. The budget should be selectable to view further details or edit the budget. Transactions associated with the budget should display in the budget detail view, including an edit button. 
    - The Accounts page should similarly expose a list of accounts, with each account selectable. Accounts should display their current total, with a list of transactions on the page, including an edit button for each transaction. Ensure that this page accounts for credit card accounts and displays them appropriately. 
    - The Categories page, similarly should expose a list of categories, with an option to add categories, and each category selectable to display further details. Selecting a category should expose an edit option along with all transactions associated with that category.
    