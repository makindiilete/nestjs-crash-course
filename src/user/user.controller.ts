import { Controller, Get, Query, Body, Param, Post, Put, Delete, ParseIntPipe, UseGuards } from '@nestjs/common';
import { CreateUserDto } from './dto/create-user.dto.js';
import { UpdateUserDto } from './dto/update-user.dto.js';
import { UserService } from './user.service.js';
import { RoleGuard } from '../guards/role.guard.js';

@Controller('user') // Every api request that starts with /user hits here
export class UserController {
  constructor(private readonly userService: UserService) {}
  
  // Get /user
  @Get()
  getUsers(@Query('name') name: string): unknown {

    return this.userService.findAllUsers(name);
  }

  @Get(':id')
  getUser(@Param('id', ParseIntPipe) id: number): unknown{
    return this.userService.findOneUser(id)
  }

  @Post()
  createUser(@Body() createUserDto: CreateUserDto){
    return this.userService.createUser(createUserDto);
  }

  @Put(':id')
  updateUser(@Param('id', ParseIntPipe) id: number, @Body() updateUserDto: UpdateUserDto){
    return this.userService.updateUser(id, updateUserDto);
  }
  
  @UseGuards(RoleGuard)
  @Delete(':id')
  deleteUser(@Param('id', ParseIntPipe) id: number){
    return this.userService.deleteUser(id);
  }
}
