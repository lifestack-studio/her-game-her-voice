# Project architecture

- When a route's page is shared by its normal and error views, use inline render wrappers for both route options so automatic code splitting retains the shared page implementation.