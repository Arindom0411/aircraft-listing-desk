# Specification

## Problem

Sellers send aircraft details as free text. Details are often missing, or two parts of the message disagree. A person has to read, retype and check everything. A wrong number can mislead a buyer.

## Users

- **Listing editor**: checks messages and approves listings
- **Buyer**: searches aircraft and reads the details

## Main flow

1. The editor pastes a seller's message
2. The app fills in the listing fields and shows the sentence each value came from
3. The app shows errors, which block publishing, and warnings, which do not
4. The editor corrects fields and confirms conflicting values
5. The editor approves, and the server checks again and saves
6. Buyers find the listing in the marketplace

## Rules

| Rule | Level |
|---|---|
| Year, model, registration, airframe hours, price and annual inspection are required | Error |
| Year, hours and price must be whole numbers | Error |
| Two different airframe hours must be confirmed by the editor | Error |
| Two different values for another number, found by the AI reader, must be confirmed | Error |
| A value from the AI is not in the message | Rejected, the field stays empty |
| Damage history is not stated | Warning |
| Registration is already listed | Refused by the server |

## Not included

Payments, bidding, price estimates, copying listings from other sites, and publishing without a person.
