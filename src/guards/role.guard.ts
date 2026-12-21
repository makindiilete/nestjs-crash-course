import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { Request } from 'express';
import { Observable } from 'rxjs';

@Injectable()
export class RoleGuard implements CanActivate {
  canActivate(
    context: ExecutionContext,
  ): boolean | Promise<boolean> | Observable<boolean> {
    // get the http request from the user
    const request: Request = context.switchToHttp().getRequest();
    // check the role from the http header
    const role = request.headers['role'];
    if (role !== 'admin') {
      throw new UnauthorizedException('You are not allowed to perform this action')
    }
    return true;
  }
}
