import { Request } from 'express';

export interface AuthRequest extends Request {
    user?: {
        id: string;
        email: string;
        name: string;
    };
}

export interface RegisterBody {
    name: string;
    email: string;
    password: string;
}

export interface LoginBody {
    email: string;
    password: string;
}

export interface CreateDatasetBody {
    name: string;
    description?: string;
    columns: {
        name: string;
        type: 'TEXT' | 'NUMBER' | 'EMAIL' | 'DATE' | 'BOOLEAN';
        required?: boolean;
        order: number;
    }[];
}

export interface UpdateDatasetBody {
    name?: string;
    description?: string;
}