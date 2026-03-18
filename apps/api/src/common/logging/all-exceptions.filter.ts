import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import pino from 'pino';

const logger = pino();

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse();
    const request = ctx.getRequest();

    const status =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;

    const rawMessage =
      exception instanceof HttpException
        ? exception.message
        : (exception as any)?.message ?? 'Internal server error';
    const error =
      exception instanceof HttpException
        ? exception.getResponse()
        : exception;

    logger.error(
      {
        method: request.method,
        url: request.url,
        status,
        error: exception,
      },
      'Unhandled exception',
    );

    response.status(status).json({
      success: false,
      data: null,
      message: rawMessage,
      error: typeof error === 'string' ? error : JSON.stringify(error),
    });
  }
}