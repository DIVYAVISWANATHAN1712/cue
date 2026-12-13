
import AppError from "../utils/AppError.js";

const notFound = (req, res, next) => {
  next(
    new AppError(
      "The requested resource was not found.",
      404,
      "NOT_FOUND"
    )
  );
};

export default notFound;
