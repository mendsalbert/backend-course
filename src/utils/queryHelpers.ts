import { Request } from "express";

export interface PaginationOptions {
  page: number;
  limit: number;
  skip: number;
}

export interface SortOptions {
  field: string;
  order: 1 | -1;
}

export interface FilterOptions {
  [key: string]: any;
}

export interface QueryOptions {
  pagination: PaginationOptions;
  sort: SortOptions;
  filter: FilterOptions;
}

export const getPaginationOptions = (req: Request): PaginationOptions => {
  const page = Math.max(1, parseInt(req.query["page"] as string) || 1);
  const limit = Math.min(
    100,
    Math.max(1, parseInt(req.query["limit"] as string) || 10)
  );
  const skip = (page - 1) * limit;

  return { page, limit, skip };
};

export const getSortOptions = (
  req: Request,
  defaultField: string = "createdAt"
): SortOptions => {
  const sortField = (req.query["sortBy"] as string) || defaultField;
  const sortOrder = (req.query["sortOrder"] as string) || "desc";

  return {
    field: sortField,
    order: sortOrder === "asc" ? 1 : -1,
  };
};

export const getFilterOptions = (
  req: Request,
  allowedFields: string[]
): FilterOptions => {
  const filter: FilterOptions = {};

  allowedFields.forEach((field) => {
    if (req.query[field] !== undefined) {
      const value = req.query[field];

      // Handle different filter types
      if (typeof value === "string") {
        if (value.includes(",")) {
          // Handle array filters (e.g., ?role=user,admin)
          filter[field] = { $in: value.split(",") };
        } else if (value.includes(":")) {
          // Handle range filters (e.g., ?age=18:65)
          const [minStr, maxStr] = value.split(":");
          const min = Number(minStr);
          const max = Number(maxStr);
          if (!isNaN(min) && !isNaN(max)) {
            filter[field] = { $gte: min, $lte: max };
          }
        } else if (value.startsWith("!")) {
          // Handle exclusion filters (e.g., ?role=!admin)
          filter[field] = { $ne: value.substring(1) };
        } else if (value.startsWith("*")) {
          // Handle partial match filters (e.g., ?name=*john)
          filter[field] = { $regex: value.substring(1), $options: "i" };
        } else {
          // Handle exact match
          filter[field] = value;
        }
      }
    }
  });

  return filter;
};

export const buildQueryOptions = (
  req: Request,
  allowedFilterFields: string[],
  defaultSortField: string = "createdAt"
): QueryOptions => {
  return {
    pagination: getPaginationOptions(req),
    sort: getSortOptions(req, defaultSortField),
    filter: getFilterOptions(req, allowedFilterFields),
  };
};

export const createPaginationResponse = <T>(
  data: T[],
  total: number,
  options: PaginationOptions
) => {
  const totalPages = Math.ceil(total / options.limit);
  const hasNextPage = options.page < totalPages;
  const hasPrevPage = options.page > 1;

  return {
    data,
    pagination: {
      currentPage: options.page,
      totalPages,
      totalItems: total,
      itemsPerPage: options.limit,
      hasNextPage,
      hasPrevPage,
      nextPage: hasNextPage ? options.page + 1 : null,
      prevPage: hasPrevPage ? options.page - 1 : null,
    },
  };
};

export const sanitizeQueryString = (query: string): string => {
  return query.replace(/[<>{}[\]\\]/g, "");
};
