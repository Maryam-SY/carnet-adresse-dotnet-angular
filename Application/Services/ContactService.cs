using Application.DTOs;
using Application.Interfaces;
using AutoMapper;
using DITI2026.Domain.Exceptions;
using DITI2026.Domain.Interfaces;
using Domain.Entity;
using System;
using System.Collections.Generic;
using System.Text;

namespace Application.Services
{
    public class ContactService : IContactService
    {
        private readonly IUnitOfWork _unitOfWork;
        private readonly IMapper _mapper;

        public ContactService(IUnitOfWork unitOfWork, IMapper mapper)
        {
            _unitOfWork = unitOfWork;
            _mapper = mapper;
        }

        public async Task<IReadOnlyList<ContactDTO>> GetAllAsync(CancellationToken cancellationToken = default)
        {
            var contacts = await _unitOfWork.Contact.GetAllAsync(cancellationToken);
            return contacts.Select(c => _mapper.Map<ContactDTO>(c)).ToList();
        }

        public async Task<ContactDTO> GetByIdAsync(int id, CancellationToken cancellationToken = default)
        {
            var contact = await GetOrThrowAsync(id, cancellationToken);
            return _mapper.Map<ContactDTO>(contact);
        }

        public async Task<ContactDTO> CreateAsync(CreateContactDTO dto, CancellationToken cancellationToken = default)
        {
            Normalize(dto);
            await EnsureUniqueAsync(dto.Email, dto.Telephone, null, cancellationToken);

            var contact = _mapper.Map<Contact>(dto);
            await _unitOfWork.Contact.AddAsync(contact, cancellationToken);
            await _unitOfWork.SaveChangesAsync(cancellationToken);

            return _mapper.Map<ContactDTO>(contact);
        }

        public async Task<ContactDTO> UpdateAsync(int id, UpdateContactDTO dto, CancellationToken cancellationToken = default)
        {
            var contact = await GetOrThrowAsync(id, cancellationToken);

            Normalize(dto);
            await EnsureUniqueAsync(dto.Email, dto.Telephone, id, cancellationToken);

            _mapper.Map(dto, contact);
            contact.UpdatedAt = DateTime.UtcNow;

            _unitOfWork.Contact.Update(contact);
            await _unitOfWork.SaveChangesAsync(cancellationToken);

            return _mapper.Map<ContactDTO>(contact);
        }

        public async Task DeleteAsync(int id, CancellationToken cancellationToken = default)
        {
            var contact = await GetOrThrowAsync(id, cancellationToken);

            // Suppression logique (filtre global IsDeleted dans AppDbContext)
            contact.IsDeleted = true;
            contact.UpdatedAt = DateTime.UtcNow;

            _unitOfWork.Contact.Update(contact);
            await _unitOfWork.SaveChangesAsync(cancellationToken);
        }

        private async Task<Contact> GetOrThrowAsync(int id, CancellationToken cancellationToken)
        {
            var contact = await _unitOfWork.Contact.GetByIdAsync(id, cancellationToken);
            return contact ?? throw new NotFoundException(nameof(Contact), id);
        }

        private async Task EnsureUniqueAsync(string email, string telephone, int? currentId, CancellationToken cancellationToken)
        {
            if (await _unitOfWork.Contact.ExistsAsync(
                    c => c.Email == email && (currentId == null || c.Id != currentId), cancellationToken))
            {
                throw new ValidationAppException($"Un contact avec l'email '{email}' existe déjà.");
            }

            if (await _unitOfWork.Contact.ExistsAsync(
                    c => c.Telephone == telephone && (currentId == null || c.Id != currentId), cancellationToken))
            {
                throw new ValidationAppException($"Un contact avec le téléphone '{telephone}' existe déjà.");
            }
        }

        private static void Normalize(CreateContactDTO dto)
        {
            dto.NomPrenom = dto.NomPrenom.Trim();
            dto.Email = dto.Email.Trim().ToLowerInvariant();
            dto.Telephone = dto.Telephone.Trim();
            dto.Localization = dto.Localization?.Trim();
        }
    }

}
