import { Injectable, NotFoundException } from '@nestjs/common';
import { LoggerService } from './logger.service.js';
import { CreateUserDto } from './dto/create-user.dto.js';
import { UpdateUserDto } from './dto/update-user.dto.js';

interface User {
    id: string;
    name: string;
    email: string;
}

@Injectable()
export class UserService {
    constructor(private readonly loggerService: LoggerService) {}
    private users = [
        {
            id: '1',
            name: 'John Doe',
            email: 'john.doe@example.com',
        },
        {
            id: '2',
            name: 'Jane Doe',
            email: 'jane.doe@example.com',
        },
    ];
    /**
     * Filters users by case-insensitive name match using `filter()` (returns a new array).
     * @see `class/04 Providers/04-js-array-and-object-manipulations.md`
     */
    findAllUsers(name: string = ''): User[] {
        this.loggerService.logMessage(`Finding users with name: ${name}`);
        return this.users.filter(user => user.name.toLowerCase().includes(name.toLowerCase()));
    }

    /**
     * Finds the first user matching `id` using `find()` (returns item or `undefined`).
     * @see `class/04 Providers/04-js-array-and-object-manipulations.md`
     */
    findOneUser(id:string): User{
        this.loggerService.logMessage(`Finding one user with id: ${id}`)
        console.log(`${typeof id} - ${typeof this.users[0].id}`)
        const user = this.users.find(user => user.id === id)
        if(!user) throw new NotFoundException('User not found');
        return user;
    }

    /**
     * Creates a new user by spreading `createUserDto` with a generated `id` and pushing to `this.users`.
     */
    createUser(createUserDto: CreateUserDto){
        this.loggerService.logMessage(`Creating user with data: ${JSON.stringify(createUserDto)}`);
        const newUser = {id: (this.users.length + 1).toString(), ...createUserDto};
        this.users.push(newUser);
        this.loggerService.logMessage(`All users - ${JSON.stringify(this.users)}`);
        return {user: createUserDto, message: 'User created successfully!'}
    }

    /**
     * Updates a user via `findIndex()` (index or `-1`) and merges fields with `{ ...this.users[index], ...updateUserDto }`.
     * @see `class/04 Providers/04-js-array-and-object-manipulations.md`
     */
    updateUser(id: string, updateUserDto: UpdateUserDto){
        this.loggerService.logMessage(`Updating user with id: ${id}`)
        const user = this.findOneUser(id);
        const index = this.users.findIndex(user => user.id === id)
        if(index === -1) return null;
        this.users[index] = {...this.users[index], ...updateUserDto}
        this.loggerService.logMessage(`All users - ${JSON.stringify(this.users)}`);
         return {user: {id, ...updateUserDto}, message: 'User updated successfully!'}
    }

    /**
     * Deletes a user by ID. *(Stub — see `filter()` / `splice()` examples in the guide.)*
     */
    deleteUser(id: string){
        this.loggerService.logMessage(`Deleting user with id: ${id}`)
         this.loggerService.logMessage(`All users before deletion - ${JSON.stringify(this.users)}`);
        const user = this.findOneUser(id);
        const usersAfterDeletion = this.users.filter(u => u.id !== user.id);
        this.users = usersAfterDeletion;
         this.loggerService.logMessage(`Remaining users - ${JSON.stringify(this.users)}`);
        return {message: 'User deleted successfully!'}
    }
}
