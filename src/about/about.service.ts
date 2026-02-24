import { Injectable } from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import { UpdateAboutDto } from './dto/update-about.dto';

@Injectable()
export class AboutService {
  constructor(private prisma: PrismaService) {}

  async getAbout() {
    let about = await this.prisma.aboutPage.findFirst({
      include: {
        timeline: {
          orderBy: { order: 'asc' },
        },
        stats: {
          orderBy: { order: 'asc' },
        },
        teamMembers: {
          orderBy: { order: 'asc' },
        },
      },
    });

    if (!about) {
      about = await this.prisma.aboutPage.create({
        data: {},
        include: {
          timeline: true,
          stats: true,
          teamMembers: true,
        },
      });
    }

    return about;
  }

  async update(updateAboutDto: UpdateAboutDto) {
    let about = await this.prisma.aboutPage.findFirst();

    const data: any = {
      heroTitle: updateAboutDto.heroTitle,
      heroTitleAr: updateAboutDto.heroTitleAr,
      heroDescription: updateAboutDto.heroDescription,
      heroDescriptionAr: updateAboutDto.heroDescriptionAr,
    };

    if (about) {
      about = await this.prisma.aboutPage.update({
        where: { id: about.id },
        data,
        include: {
          timeline: {
            orderBy: { order: 'asc' },
          },
          stats: {
            orderBy: { order: 'asc' },
          },
          teamMembers: {
            orderBy: { order: 'asc' },
          },
        },
      });
    } else {
      about = await this.prisma.aboutPage.create({
        data,
        include: {
          timeline: true,
          stats: true,
          teamMembers: true,
        },
      });
    }

    // Update timeline
    if (updateAboutDto.timeline) {
      await this.prisma.aboutTimeline.deleteMany({
        where: { aboutPageId: about.id },
      });

      await this.prisma.aboutTimeline.createMany({
        data: updateAboutDto.timeline.map((item) => ({
          aboutPageId: about.id,
          year: item.year,
          title: item.title,
          titleAr: item.titleAr,
          description: item.description,
          descriptionAr: item.descriptionAr,
          order: item.order || 0,
        })),
      });
    }

    // Update stats
    if (updateAboutDto.stats) {
      await this.prisma.aboutStat.deleteMany({
        where: { aboutPageId: about.id },
      });

      await this.prisma.aboutStat.createMany({
        data: updateAboutDto.stats.map((stat) => ({
          aboutPageId: about.id,
          value: stat.value,
          label: stat.label,
          labelAr: stat.labelAr,
          order: stat.order || 0,
        })),
      });
    }

    // Update team members
    if (updateAboutDto.teamMembers) {
      await this.prisma.aboutTeamMember.deleteMany({
        where: { aboutPageId: about.id },
      });

      await this.prisma.aboutTeamMember.createMany({
        data: updateAboutDto.teamMembers.map((member) => ({
          aboutPageId: about.id,
          name: member.name,
          role: member.role,
          roleAr: member.roleAr,
          image: member.image,
          order: member.order || 0,
        })),
      });
    }

    return this.getAbout();
  }
}
