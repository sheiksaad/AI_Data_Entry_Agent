import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import prisma from '../prisma/client';
import { RegisterBody, LoginBody, AuthRequest } from '../types';

const generateToken = (payload: { id: string; email: string; name: string }) => {
    return jwt.sign(payload, process.env.JWT_SECRET!, { expiresIn: '7d' });
};

export const register = async (
    req: Request<{}, {}, RegisterBody>,
    res: Response
): Promise<void> => {
    try {
        const { name, email, password } = req.body;

        if (!name || !email || !password) {
            res.status(400).json({ message: 'Name, email aur password required hain' });
            return;
        }

        if (password.length < 6) {
            res.status(400).json({ message: 'Password kam az kam 6 characters ka hona chahiye' });
            return;
        }

        const existingUser = await prisma.user.findUnique({ where: { email } });
        if (existingUser) {
            res.status(409).json({ message: 'Yeh email pehle se registered hai' });
            return;
        }

        const hashedPassword = await bcrypt.hash(password, 12);

        const user = await prisma.user.create({
            data: { name, email, password: hashedPassword },
            select: { id: true, name: true, email: true, createdAt: true },
        });

        const token = generateToken({ id: user.id, email: user.email, name: user.name });

        res.status(201).json({
            message: 'Account ban gaya!',
            token,
            user,
        });
    } catch (error) {
        console.error('Register error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

export const login = async (
    req: Request<{}, {}, LoginBody>,
    res: Response
): Promise<void> => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            res.status(400).json({ message: 'Email aur password required hain' });
            return;
        }

        const user = await prisma.user.findUnique({ where: { email } });
        if (!user) {
            res.status(401).json({ message: 'Email ya password galat hai' });
            return;
        }

        const isPasswordValid = await bcrypt.compare(password, user.password);
        if (!isPasswordValid) {
            res.status(401).json({ message: 'Email ya password galat hai' });
            return;
        }

        const token = generateToken({ id: user.id, email: user.email, name: user.name });

        res.json({
            message: 'Login ho gaye!',
            token,
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                createdAt: user.createdAt,
            },
        });
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

export const getMe = async (
    req: AuthRequest,
    res: Response
): Promise<void> => {
    try {
        const user = await prisma.user.findUnique({
            where: { id: req.user!.id },
            select: { id: true, name: true, email: true, createdAt: true },
        });

        if (!user) {
            res.status(404).json({ message: 'User nahi mila' });
            return;
        }

        res.json({ user });
    } catch (error) {
        res.status(500).json({ message: 'Server error' });
    }
};