import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpStatus,
} from '@nestjs/common';
import { Response } from 'express';
import { Error as MongooseError, mongo } from 'mongoose';

/**
 * Mongoose throws driver-level errors that Nest does not recognise, so they
 * surface as 500s. The most common one is a CastError from an id that is not a
 * valid ObjectId, which is a client mistake and belongs in the 4xx range.
 */
@Catch(
  MongooseError.CastError,
  MongooseError.ValidationError,
  mongo.MongoServerError,
)
export class MongoExceptionFilter implements ExceptionFilter {
  catch(
    exception:
      | MongooseError.CastError
      | MongooseError.ValidationError
      | mongo.MongoServerError,
    host: ArgumentsHost,
  ) {
    const response = host.switchToHttp().getResponse<Response>();

    if (exception instanceof MongooseError.CastError) {
      return response.status(HttpStatus.BAD_REQUEST).json({
        statusCode: HttpStatus.BAD_REQUEST,
        message: `Invalid ${exception.path}: ${String(exception.value)}`,
        error: 'Bad Request',
      });
    }

    if (exception instanceof MongooseError.ValidationError) {
      return response.status(HttpStatus.BAD_REQUEST).json({
        statusCode: HttpStatus.BAD_REQUEST,
        message: Object.values(exception.errors).map((e) => e.message),
        error: 'Bad Request',
      });
    }

    if (exception.code === 11000) {
      return response.status(HttpStatus.CONFLICT).json({
        statusCode: HttpStatus.CONFLICT,
        message: 'Resource already exists',
        error: 'Conflict',
      });
    }

    return response.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      message: 'Internal server error',
    });
  }
}
