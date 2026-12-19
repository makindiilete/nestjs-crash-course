import { Controller, Get, Query, Body, Param, Post, Put, Delete } from '@nestjs/common';
import { CreateUserDto } from './dto/create-user.dto.js';
import { UpdateUserDto } from './dto/update-user.dto.js';
import { UserService } from './user.service.js';

@Controller('user') // Every api request that starts with /user hits here
export class UserController {
  constructor(private readonly userService: UserService) {}
  
  // Get /user
  @Get()
  getUsers(@Query('name') name: string): unknown {

    return this.userService.findAllUsers(name);
  }

  @Get(':id')
  getUser(@Param('id') id: string): unknown{
    return this.userService.findOneUser(id)
  }

  @Post()
  createUser(@Body() createUserDto: CreateUserDto){
    return this.userService.createUser(createUserDto);
  }

  @Put(':id')
  updateUser(@Param('id') id: string, @Body() updateUserDto: UpdateUserDto){
    return this.userService.updateUser(id, updateUserDto);
  }

  @Delete(':id')
  deleteUser(@Param('id') id: string){
    return this.userService.deleteUser(id);
  }
}
