import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';
import { CreateCategoryDto, UpdateCategoryDto } from './dto';

@Injectable()
export class CategoriesService {
  constructor(private readonly prisma: PrismaService) {}

  private toSlug(value: string): string {
    return value
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }

  async findAll() {
    return this.prisma.skillCategory.findMany({
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      include: {
        _count: {
          select: { skills: true },
        },
      },
    });
  }

  async findById(id: string) {
    const category = await this.prisma.skillCategory.findUnique({
      where: { id },
      include: {
        skills: {
          orderBy: { name: 'asc' },
        },
        _count: {
          select: { skills: true },
        },
      },
    });

    if (!category) {
      throw new NotFoundException('Skill category not found');
    }

    return category;
  }

  async create(dto: CreateCategoryDto) {
    const name = dto.name.trim();
    const slug = dto.slug ? this.toSlug(dto.slug) : this.toSlug(name);

    const existing = await this.prisma.skillCategory.findFirst({
      where: {
        OR: [
          { name: { equals: name, mode: 'insensitive' } },
          { slug },
        ],
      },
    });

    if (existing) {
      throw new ConflictException('A category with this name or slug already exists');
    }

    return this.prisma.skillCategory.create({
      data: {
        name,
        slug,
        description: dto.description?.trim(),
        icon: dto.icon?.trim(),
        sortOrder: dto.sortOrder ?? 0,
      },
    });
  }

  async update(id: string, dto: UpdateCategoryDto) {
    const existing = await this.prisma.skillCategory.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Skill category not found');
    }

    const data: Record<string, any> = {};
    if (dto.name !== undefined) {
      data.name = dto.name.trim();
      if (dto.slug === undefined) {
        data.slug = this.toSlug(dto.name);
      }
    }
    if (dto.slug !== undefined) data.slug = this.toSlug(dto.slug);
    if (dto.description !== undefined) data.description = dto.description.trim();
    if (dto.icon !== undefined) data.icon = dto.icon.trim();
    if (dto.sortOrder !== undefined) data.sortOrder = dto.sortOrder;

    return this.prisma.skillCategory.update({
      where: { id },
      data,
    });
  }

  async remove(id: string) {
    const existing = await this.prisma.skillCategory.findUnique({
      where: { id },
      include: { _count: { select: { skills: true } } },
    });

    if (!existing) {
      throw new NotFoundException('Skill category not found');
    }

    if (existing._count.skills > 0) {
      throw new ConflictException('Cannot delete a category that still has skills assigned');
    }

    await this.prisma.skillCategory.delete({ where: { id } });
    return { message: 'Category deleted successfully' };
  }
}

