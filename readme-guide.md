# Folder Structure


`Context` - Context should not contain business logic. Its sole purpose is to manage the state of a feature. Any business logic, data fetching, or API calls should be handled by hooks, services, or other utilities, and the results should be passed to the context for state management.

`Hooks` - Hooks should be used to encapsulate reusable logic that can be used across different components. Hooks should be used to fetch data from the API, handle form submissions, and manage component state.

`Services` - Services should be used to handle business logic that can be used across different features. Services should be used to fetch data from the API, handle form submissions, and manage component state.

`Utils` - Utils should be used to handle utility functions that can be used across different features. Utils should be used to fetch data from the API, handle form submissions, and manage component state.

`Constants` - Constants should be used to store hardcoded values that are used across multiple features of the application. check if the the constant can be fetched from the API if not then hardcode it.


`_archive` -

