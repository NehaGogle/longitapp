import React from 'react';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import App from '../App.jsx';
import { EMPTY_PROPERTY_FILTERS, filterProperties, propertyPrice } from '../property/propertyData.js';

describe('Real Estate listings',()=>{
  it('compares lakh and crore prices on the same scale',()=>{
    expect(propertyPrice('₹85 Lakh')).toBe(8500000);
    expect(propertyPrice('₹1.8 Cr')).toBe(18000000);
    expect(propertyPrice('₹1,25,00,000')).toBe(12500000);
    expect(propertyPrice('Price on request')).toBeNull();
    const properties = [{price:'₹1.8 Cr'},{price:'₹85 Lakh'},{price:'Price on request'},{price:'₹28,000 / month',mode:'rent'}];
    expect(filterProperties(properties,{...EMPTY_PROPERTY_FILTERS,limit:'10000000'},'lowest')).toEqual([properties[1]]);
    expect(filterProperties(properties,EMPTY_PROPERTY_FILTERS,'highest')).toEqual([properties[0],properties[1],properties[2]]);
  });

  it('can shortlist a rental and restore the shortlist when the demo reopens',async()=>{
    const user = userEvent.setup();
    window.location.hash = '#/demo/property';
    const view = render(<App/>);
    const search = await screen.findByRole('form',{name:'Find a property'});
    await user.click(within(search).getByRole('button',{name:'Rent'}));
    await user.selectOptions(within(search).getByLabelText('Max budget'),'40000');
    await user.click(within(search).getByRole('button',{name:'Search properties'}));
    expect(screen.getByRole('button',{name:'View Grove Apartment'})).toBeInTheDocument();
    expect(screen.queryByRole('button',{name:'View Canopy Villa'})).toBeNull();
    await user.click(screen.getByRole('button',{name:'Save Grove Apartment'}));
    await waitFor(()=>expect(localStorage.getItem('longitapp.property-demo.v1')).toContain('grove-apartment'));
    view.unmount();

    render(<App/>);
    await user.click(await screen.findByRole('button',{name:'Open shortlist, 1 saved'}));
    expect(screen.getByRole('heading',{name:'Your shortlist'})).toBeInTheDocument();
    expect(screen.getByRole('button',{name:'View Grove Apartment'})).toBeInTheDocument();
  });

  it('restores a saved advanced search and compares matching homes',async()=>{
    const user = userEvent.setup();
    window.location.hash = '#/demo/property';
    const view = render(<App/>);
    const search = within(await screen.findByRole('form',{name:'Find a property'}));
    await user.click(search.getByRole('button',{name:'More filters'}));
    await user.selectOptions(search.getByLabelText('Bedrooms'),'3');
    await user.type(search.getByLabelText('Minimum area (sq ft)'),'2000');
    await user.selectOptions(search.getByLabelText('Availability'),'Ready to move');
    await user.click(search.getByRole('button',{name:'Search properties'}));
    expect(screen.getByText('2 properties for sale')).toBeInTheDocument();
    await user.click(screen.getByRole('button',{name:'Save this search'}));
    view.unmount();

    render(<App/>);
    await user.click(await screen.findByRole('button',{name:'Saved searches (1)'}));
    const savedSearches = within(screen.getByRole('dialog',{name:'Saved searches'}));
    await user.click(savedSearches.getByRole('button',{name:/^Buy 3\+ beds/}));
    expect(screen.getByText('2 properties for sale')).toBeInTheDocument();
    expect(screen.queryByRole('button',{name:'View Orchard House'})).toBeNull();

    await user.click(screen.getByRole('button',{name:'Compare Skyline Penthouse'}));
    expect(screen.getByRole('button',{name:'Compare properties'})).toBeDisabled();
    await user.click(screen.getByRole('button',{name:'Compare Garden View Villa'}));
    await user.click(screen.getByRole('button',{name:'Compare properties'}));
    const comparison = within(screen.getByRole('table',{name:'Property comparison'}));
    expect(comparison.getByRole('columnheader',{name:/Skyline Penthouse/})).toBeInTheDocument();
    expect(comparison.getByRole('columnheader',{name:/Garden View Villa/})).toBeInTheDocument();
    expect(comparison.getByRole('rowheader',{name:'Furnishing'})).toBeInTheDocument();
  });

  it('opens rentals for the selected neighbourhood',async()=>{
    const user = userEvent.setup();
    window.location.hash = '#/demo/property';
    render(<App/>);
    await user.click(await screen.findByRole('button',{name:'Browse Indiranagar for rent'}));
    expect(screen.getByText('2 properties for rent')).toBeInTheDocument();
    expect(screen.getByRole('button',{name:'View Highline Penthouse'})).toBeInTheDocument();
    expect(screen.queryByRole('button',{name:'View Grove Apartment'})).toBeNull();
  });
});
